// A URL from a viewed file reaches open.sh as one argument: the shell does not run
// text from the file. A stub ~/.config/far2l/open.sh under a temporary HOME logs the
// arguments and exits, so no browser starts. The marker files M1..M5 exist only if the
// shell ran a command that came from the file.
mydir=WorkDir()
profile=mydir + "/profile"
left=mydir + "/left"
right=mydir + "/right"
home=mydir + "/home"
log=home + "/opened.log"

MkdirsAll([left, right, home + "/.config/far2l"], 0755)
SaveTextFile(home + "/.config/far2l/open.sh", ["#!/bin/sh", "printf '%s\\n' \"$#\" \"$@\" >> \"$HOME/opened.log\"", "exit 0"])
Chmod(home + "/.config/far2l/open.sh", 0755)

// Single-quoted JS strings: no interpolation of $, and \\ is one backslash in the file.
var hostile = 'http://127.0.0.1:9/a\\b;touch$IFS$HOME/M1&touch$IFS$HOME/M2|touch$IFS$HOME/M3;`touch$IFS$HOME/M4`'
var query = 'http://127.0.0.1:9/p?a=1&b=2'
var cut = 'http://127.0.0.1:9/x$(touch$IFS$HOME/M5)'
SaveTextFile(left + "/hostile.txt", [hostile])
SaveTextFile(left + "/query.txt", [query])
SaveTextFile(left + "/cut.txt", [cut])

var oldHome = SetEnv("HOME", home)

// Restores HOME of the harness, then ends the run.
function Fail(msg) {
	SetEnv("HOME", oldHome)
	Panic(msg)
}

function ReadLog() {
	if (!Exists(log))
		return ""
	var b = ReadFile(log)
	var s = ""
	for (var i = 0; i < b.length; i++)
		s += String.fromCharCode(b[i])
	return s
}

// Opens the file in the viewer, focuses its only link with Tab and presses Enter.
// Waits at most 10 s for the full log, then checks that no marker appeared.
function CheckLink(name, url, markers) {
	TypeFKey(3)
	ExpectString("left/" + name)
	TypeTab()
	TypeEnter()
	var want = "1\n" + url + "\n"
	var got = ""
	for (var t = 0; t < 100 && got != want; t++) {
		Sleep(100)
		got = ReadLog()
	}
	// Injected commands run as background jobs: give them time to land.
	Sleep(1000)
	got = ReadLog()
	for (var m = 0; m < markers.length; m++) {
		if (Exists(home + "/" + markers[m]))
			Fail(name + ": the shell ran injected text, " + markers[m] + " exists")
	}
	if (got != want) {
		Log(name + ": opened.log is [" + got + "], want [" + want + "]")
		Fail(name + ": open.sh did not get the URL as one argument")
	}
	if (Exists(log))
		Remove(log)
	TypeEscape()
}

RemoveAll(profile)
StartAppWithSize(["--tty", "--nodetect", "--mortal", "-u", profile, "-cd", left, "-cd", right], 120, 30);
ExpectString("Help - FAR2L");
TypeEscape()
ExpectString("OSC52");
TypeEscape()

// Panel order below "/..": cut.txt, hostile.txt, query.txt.
TypeDown(2)
CheckLink("hostile.txt", hostile, ["M1", "M2", "M3", "M4"])
TypeDown(1)
CheckLink("query.txt", query, [])
TypeUp(2)
// The link body stops at "(", so the URL is cut after "$".
CheckLink("cut.txt", 'http://127.0.0.1:9/x$', ["M5"])

SetEnv("HOME", oldHome)

TypeFKey(10)
ExpectString("Do you want to quit FAR?")
TypeEnter()
ExpectAppExit(0)
0;
