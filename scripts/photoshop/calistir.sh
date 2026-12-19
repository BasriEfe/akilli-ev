#!/bin/zsh
# Photoshop betiğini çalıştırır. Kullanım: scripts/photoshop/calistir.sh 01-logo.jsx
R="${0:A:h:h:h}"
osascript - "$R" "$1" <<'A'
on run {r, f}
  with timeout of 900 seconds
    tell application "/Applications/Adobe Photoshop 2026/Adobe Photoshop 2026.app" to do javascript "var ROOT='" & r & "'; $.evalFile(ROOT+'/scripts/photoshop/" & f & "')"
  end timeout
end run
A
