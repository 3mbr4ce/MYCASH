//go:build windows

// MYCASH for Windows (part of MYSUITE): debt registry + monthly cash-flow planner. The UI is the shared web UI
// (web/ in the repo, embedded as ui/index.html) in a frameless WebView2 window; LAN sync lives in syncnet.
package main

import (
	_ "embed"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"
	"unicode/utf16"
	"unsafe"

	"mycash/syncnet"

	webview2 "github.com/jchv/go-webview2"
	"github.com/jchv/go-webview2/pkg/edge"
	"golang.org/x/sys/windows"
)

//go:embed ui/index.html
var indexHTML string

const (
	appName    = "MYCASH"
	appVersion = "0.0.4"
)

func init() { runtime.LockOSThread() } // all Win32 / WebView2 calls happen on the window's thread

var (
	user32              = windows.NewLazySystemDLL("user32.dll")
	procReleaseCapture  = user32.NewProc("ReleaseCapture")
	procPostMessageW    = user32.NewProc("PostMessageW")
	procSendMessageW    = user32.NewProc("SendMessageW")
	procShowWindow      = user32.NewProc("ShowWindow")
	procSetWindowPos    = user32.NewProc("SetWindowPos")
	procGetWindowRect   = user32.NewProc("GetWindowRect")
	procMonitorFromWin  = user32.NewProc("MonitorFromWindow")
	procGetMonitorInfoW = user32.NewProc("GetMonitorInfoW")
	procGetDpiForSystem = user32.NewProc("GetDpiForSystem")
	procMessageBoxW     = user32.NewProc("MessageBoxW")
	procLoadImageW      = user32.NewProc("LoadImageW")
	procGetSystemMetric = user32.NewProc("GetSystemMetrics")
	procFindWindowW     = user32.NewProc("FindWindowW")
	procSetForeground   = user32.NewProc("SetForegroundWindow")
	procIsIconic        = user32.NewProc("IsIconic")
	comdlg32            = windows.NewLazySystemDLL("comdlg32.dll")
	procGetSaveFileName = comdlg32.NewProc("GetSaveFileNameW")
	shell32             = windows.NewLazySystemDLL("shell32.dll")
	procShellExecuteW   = shell32.NewProc("ShellExecuteW")
	dwmapi              = windows.NewLazySystemDLL("dwmapi.dll")
	procDwmSetWindowAtt = dwmapi.NewProc("DwmSetWindowAttribute")
)

type rect struct{ Left, Top, Right, Bottom int32 }
type monitorInfo struct {
	CbSize    uint32
	RcMonitor rect
	RcWork    rect
	DwFlags   uint32
}

func messageBox(text string) {
	t, _ := windows.UTF16PtrFromString(text)
	c, _ := windows.UTF16PtrFromString(appName)
	procMessageBoxW.Call(0, uintptr(unsafe.Pointer(t)), uintptr(unsafe.Pointer(c)), 0x10|0x40000)
}

// OPENFILENAMEW (commdlg.h)
type openFileName struct {
	lStructSize       uint32
	hwndOwner         uintptr
	hInstance         uintptr
	lpstrFilter       *uint16
	lpstrCustomFilter *uint16
	nMaxCustFilter    uint32
	nFilterIndex      uint32
	lpstrFile         *uint16
	nMaxFile          uint32
	lpstrFileTitle    *uint16
	nMaxFileTitle     uint32
	lpstrInitialDir   *uint16
	lpstrTitle        *uint16
	Flags             uint32
	nFileOffset       uint16
	nFileExtension    uint16
	lpstrDefExt       *uint16
	lCustData         uintptr
	lpfnHook          uintptr
	lpTemplateName    *uint16
	pvReserved        uintptr
	dwReserved        uint32
	FlagsEx           uint32
}

func utf16z(s string) []uint16 { return append(utf16.Encode([]rune(s)), 0) }

// saveFileDialog shows the Windows "Save as" dialog for a PDF; returns "" when cancelled. Runs on the UI thread.
func saveFileDialog(owner uintptr, name string) string {
	buf := make([]uint16, 2048)
	copy(buf, utf16.Encode([]rune(name)))
	filter := utf16z("PDF (*.pdf)\x00*.pdf\x00")
	ext := utf16z("pdf")
	title := utf16z("MYCASH – PDF")
	var initial []uint16
	if home := os.Getenv("USERPROFILE"); home != "" {
		if st, err := os.Stat(filepath.Join(home, "Downloads")); err == nil && st.IsDir() {
			initial = utf16z(filepath.Join(home, "Downloads"))
		}
	}
	ofn := openFileName{hwndOwner: owner, lpstrFilter: &filter[0], nFilterIndex: 1, lpstrFile: &buf[0], nMaxFile: uint32(len(buf)),
		lpstrDefExt: &ext[0], lpstrTitle: &title[0], Flags: 0x2 | 0x8 | 0x800 | 0x80000} // OVERWRITEPROMPT|NOCHANGEDIR|PATHMUSTEXIST|EXPLORER
	ofn.lStructSize = uint32(unsafe.Sizeof(ofn))
	if initial != nil {
		ofn.lpstrInitialDir = &initial[0]
	}
	if r, _, _ := procGetSaveFileName.Call(uintptr(unsafe.Pointer(&ofn))); r == 0 {
		return ""
	}
	return windows.UTF16ToString(buf)
}

func jsonResult(v map[string]interface{}) string { b, _ := json.Marshal(v); return string(b) }

func systemScale() float64 {
	if procGetDpiForSystem.Find() == nil {
		if dpi, _, _ := procGetDpiForSystem.Call(); dpi >= 96 {
			return float64(dpi) / 96.0
		}
	}
	return 1
}

func hasArg(name string) bool {
	for _, a := range os.Args[1:] {
		if strings.EqualFold(a, name) {
			return true
		}
	}
	return false
}

// maximize/restore for the frameless (WS_POPUP) window: fill the monitor's work area (taskbar stays visible).
type winState struct {
	hwnd  uintptr
	max   bool
	saved rect
}

func (s *winState) toggleMax() {
	if s.max {
		r := s.saved
		procSetWindowPos.Call(s.hwnd, 0, uintptr(r.Left), uintptr(r.Top), uintptr(r.Right-r.Left), uintptr(r.Bottom-r.Top), 0x0004|0x0040)
		s.max = false
		return
	}
	procGetWindowRect.Call(s.hwnd, uintptr(unsafe.Pointer(&s.saved)))
	mon, _, _ := procMonitorFromWin.Call(s.hwnd, 2) // MONITOR_DEFAULTTONEAREST
	mi := monitorInfo{CbSize: uint32(unsafe.Sizeof(monitorInfo{}))}
	procGetMonitorInfoW.Call(mon, uintptr(unsafe.Pointer(&mi)))
	r := mi.RcWork
	procSetWindowPos.Call(s.hwnd, 0, uintptr(r.Left), uintptr(r.Top), uintptr(r.Right-r.Left), uintptr(r.Bottom-r.Top), 0x0004|0x0040)
	s.max = true
}

func main() {
	if hasArg("--selftest") { // headless check (no window): storage + pairing + sync on loopback
		out := os.Stdout
		path := filepath.Join(os.TempDir(), "mycash-selftest.txt")
		if f, err := os.Create(path); err == nil {
			out = f
			defer f.Close()
		}
		okk := syncnet.SelfTest(out, 47960)
		if out != os.Stdout {
			out.Close()
		}
		if okk {
			os.Exit(0)
		}
		os.Exit(1)
	}
	local := os.Getenv("LOCALAPPDATA")
	if local == "" {
		local = os.TempDir()
	}
	base := filepath.Join(local, appName)
	_ = os.MkdirAll(base, 0o700)
	if f, err := os.OpenFile(filepath.Join(base, "mycash.log"), os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0o600); err == nil {
		log.SetOutput(f)
		defer f.Close()
	}
	log.Printf("MYCASH %s starting", appVersion)

	// single instance: bring the running window to the front instead
	mxName, _ := windows.UTF16PtrFromString(`Local\MYCASH.single-instance`)
	createMutex := windows.NewLazySystemDLL("kernel32.dll").NewProc("CreateMutexW")
	mxh, _, mxErr := createMutex.Call(0, 0, uintptr(unsafe.Pointer(mxName)))
	for i := 0; i < 60 && hasArg("--after-reset") && mxh != 0 && mxErr == windows.ERROR_ALREADY_EXISTS; i++ {
		windows.CloseHandle(windows.Handle(mxh)) // the old window is still closing after "Reset all data"
		time.Sleep(100 * time.Millisecond)
		mxh, _, mxErr = createMutex.Call(0, 0, uintptr(unsafe.Pointer(mxName)))
	}
	if mxh != 0 && mxErr == windows.ERROR_ALREADY_EXISTS {
		t, _ := windows.UTF16PtrFromString("MYCASH")
		if h, _, _ := procFindWindowW.Call(0, uintptr(unsafe.Pointer(t))); h != 0 {
			if ic, _, _ := procIsIconic.Call(h); ic != 0 {
				procShowWindow.Call(h, 9) // SW_RESTORE
			}
			procSetForeground.Call(h)
		}
		return
	}

	// "Reset all data" asked to wipe the WebView2 profile (cache, storage); it can only be deleted while no window uses it
	resetMark := filepath.Join(base, "reset-webview2")
	if _, err := os.Stat(resetMark); err == nil {
		var err error
		for i := 0; i < 20; i++ { // WebView2 helper processes of the old window may still hold files for a moment
			if err = os.RemoveAll(filepath.Join(base, "WebView2")); err == nil {
				break
			}
			time.Sleep(250 * time.Millisecond)
		}
		if err != nil {
			log.Printf("reset: WebView2 folder: %v", err)
		} else {
			_ = os.Remove(resetMark)
			log.Printf("reset: WebView2 data deleted")
		}
	}

	host, _ := os.Hostname()
	if host == "" {
		host = "Windows PC"
	}
	node, err := syncnet.NewNode(filepath.Join(base, "data"), "windows", appVersion, host, syncnet.DefaultPort)
	if err != nil {
		messageBox("Could not open the MYCASH data folder:\n" + err.Error())
		return
	}
	if err := node.Start(); err != nil {
		log.Printf("sync listener: %v", err) // the UI shows "Sync is off"
	}
	defer node.Stop()

	scale := systemScale()
	w := webview2.NewWithOptions(webview2.WebViewOptions{
		Debug:     hasArg("--debug"),
		AutoFocus: true,
		DataPath:  filepath.Join(base, "WebView2"),
		WindowOptions: webview2.WindowOptions{
			Title:     appName,
			Width:     uint(1200 * scale),
			Height:    uint(800 * scale),
			Center:    true,
			Frameless: true,
		},
	})
	if w == nil {
		messageBox("Could not start the Microsoft Edge WebView2 Runtime.\n\nIt ships with Windows 10/11; if it is missing, install it from\nhttps://go.microsoft.com/fwlink/p/?LinkId=2124703")
		return
	}
	defer w.Destroy()
	hwnd := uintptr(w.Window())
	ws := &winState{hwnd: hwnd}
	webview2.SetMinSize(w, int32(760*scale), int32(520*scale))

	var hinst windows.Handle
	if err := windows.GetModuleHandleEx(0, nil, &hinst); err == nil {
		name, _ := windows.UTF16PtrFromString("APP")
		for i, sm := range []uintptr{11, 49} { // SM_CXICON, SM_CXSMICON
			sz, _, _ := procGetSystemMetric.Call(sm)
			if ico, _, _ := procLoadImageW.Call(uintptr(hinst), uintptr(unsafe.Pointer(name)), 1, sz, sz, 0); ico != 0 {
				procSendMessageW.Call(hwnd, 0x0080, uintptr(1-i), ico) // WM_SETICON
			}
		}
	}
	if procDwmSetWindowAtt.Find() == nil {
		pref := int32(2) // DWMWCP_ROUND (Windows 11)
		procDwmSetWindowAtt.Call(hwnd, 33, uintptr(unsafe.Pointer(&pref)), 4)
		dark := int32(1) // DWMWA_USE_IMMERSIVE_DARK_MODE
		procDwmSetWindowAtt.Call(hwnd, 20, uintptr(unsafe.Pointer(&dark)), 4)
	}
	chromium := webview2.Chromium(w)
	if c2 := chromium.GetController().GetICoreWebView2Controller2(); c2 != nil {
		_ = c2.PutDefaultBackgroundColor(edge.COREWEBVIEW2_COLOR{A: 255, R: 0x12, G: 0x12, B: 0x14})
	}
	if s, err := chromium.GetSettings(); err == nil {
		_ = s.PutIsStatusBarEnabled(false)
		_ = s.PutIsZoomControlEnabled(false)
		if !hasArg("--debug") {
			_ = s.PutAreDevToolsEnabled(false)
		}
	}

	eval := func(js string) { w.Dispatch(func() { w.Eval(js) }) }
	node.OnChange = func() { eval("window.MC_event && window.MC_event('change')") }
	node.OnPair = func() { eval("window.MC_event && window.MC_event('pair')") }

	// mcCall(id, method, argsJSON): runs off the UI thread, answers through window.MC_done(id, result)
	_ = w.Bind("mcCall", func(id int64, method, args string) {
		done := func(res string) { eval(fmt.Sprintf("window.MC_done && window.MC_done(%d, %s)", id, res)) }
		var a []string
		_ = json.Unmarshal([]byte(args), &a)
		arg := func(i int) string {
			if i < len(a) {
				return a[i]
			}
			return ""
		}
		switch method {
		case "exit":
			w.Dispatch(func() { webview2.ForceClose(w) })
			return
		case "reset":
			go func() {
				res := node.Call("reset", "[]")
				if strings.Contains(res, `"ok":true`) {
					_ = os.WriteFile(resetMark, []byte("1"), 0o600)
				}
				done(res)
				if !strings.Contains(res, `"ok":true`) {
					return
				}
				time.Sleep(900 * time.Millisecond)
				if exe, err := os.Executable(); err == nil {
					if err := exec.Command(exe, "--after-reset").Start(); err != nil {
						log.Printf("reset: restart failed: %v", err)
					}
				}
				w.Dispatch(func() { webview2.ForceClose(w) })
			}()
			return
		case "savePdf":
			name, data := arg(0), arg(1)
			pdf, err := base64.StdEncoding.DecodeString(data)
			if err != nil || len(pdf) < 5 || string(pdf[:5]) != "%PDF-" {
				done(jsonResult(map[string]interface{}{"ok": false, "error": "bad PDF data"}))
				return
			}
			w.Dispatch(func() {
				path := saveFileDialog(hwnd, name)
				go func() {
					if path == "" {
						done(`{"cancel":true}`)
						return
					}
					if err := os.WriteFile(path, pdf, 0o644); err != nil {
						done(jsonResult(map[string]interface{}{"ok": false, "error": err.Error()}))
						return
					}
					done(jsonResult(map[string]interface{}{"ok": true, "path": path, "name": filepath.Base(path)}))
				}()
			})
			return
		case "pdfAction":
			op, path := arg(0), arg(1)
			if _, err := os.Stat(path); err != nil || !strings.EqualFold(filepath.Ext(path), ".pdf") {
				done(`{"ok":false,"error":"file not found"}`)
				return
			}
			if op == "folder" {
				_ = exec.Command("explorer.exe", "/select,"+path).Start()
			} else {
				verb, _ := windows.UTF16PtrFromString("open")
				file, _ := windows.UTF16PtrFromString(path)
				procShellExecuteW.Call(hwnd, uintptr(unsafe.Pointer(verb)), uintptr(unsafe.Pointer(file)), 0, 0, 1)
			}
			done(`{"ok":true}`)
			return
		}
		go func() { done(node.Call(method, args)) }()
	})
	_ = w.Bind("mcWin", func(op string, arg int) {
		switch op {
		case "drag":
			if ws.max {
				return
			}
			procReleaseCapture.Call()
			procPostMessageW.Call(hwnd, 0x00A1, 2, 0) // WM_NCLBUTTONDOWN, HTCAPTION
		case "resize":
			if arg >= 10 && arg <= 17 && !ws.max {
				procReleaseCapture.Call()
				procPostMessageW.Call(hwnd, 0x00A1, uintptr(arg), 0)
			}
		case "min":
			procShowWindow.Call(hwnd, 6) // SW_MINIMIZE
		case "max":
			w.Dispatch(ws.toggleMax)
		case "close":
			w.Dispatch(func() { webview2.ForceClose(w) })
		}
	})
	w.SetHtml(indexHTML)
	log.Printf("window up")
	w.Run()
	log.Printf("exit")
	time.Sleep(50 * time.Millisecond)
}
