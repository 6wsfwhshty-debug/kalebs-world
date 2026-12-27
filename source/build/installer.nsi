; Installs for the person signed in to Windows. No administrator password needed.
Unicode true
!include MUI2.nsh
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\KalebsWorld"
Name "Kaleb's World"
OutFile "${OUT}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Kalebs World"
SetCompressor /SOLID lzma
SetCompressorDictSize 64
VIProductVersion "${VER}.0"
VIAddVersionKey ProductName "Kaleb's World"
VIAddVersionKey FileDescription "Kaleb's World installer"
VIAddVersionKey FileVersion "${VER}"
VIAddVersionKey LegalCopyright ""
!define MUI_ICON "${ICO}"
!define MUI_UNICON "${ICO}"
!define MUI_WELCOMEPAGE_TITLE "Install Kaleb's World"
!define MUI_WELCOMEPAGE_TEXT "This puts Kaleb's World on this PC. After that, new versions arrive by themselves.$\r$\n$\r$\nClick Install to start."
!define MUI_FINISHPAGE_RUN "$INSTDIR\Kalebs World.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Play now"
!define MUI_FINISHPAGE_TITLE "Kaleb's World is installed"
!define MUI_FINISHPAGE_TEXT "You can open it from the desktop or the Start menu."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE English
!macro STOP
  nsExec::Exec 'taskkill /IM "Kalebs World.exe"'
  Pop $0
  StrCmp $0 "0" 0 +2
  Sleep 2500
!macroend
Section
  !insertmacro STOP
  RMDir /r "$INSTDIR\resources"
  SetOutPath "$INSTDIR"
  File /r "${SRC}/*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortCut "$DESKTOP\Kaleb's World.lnk" "$INSTDIR\Kalebs World.exe"
  CreateShortCut "$SMPROGRAMS\Kaleb's World.lnk" "$INSTDIR\Kalebs World.exe"
  WriteRegStr HKCU "${KEY}" DisplayName "Kaleb's World"
  WriteRegStr HKCU "${KEY}" DisplayVersion "${VER}"
  WriteRegStr HKCU "${KEY}" Publisher "Kaleb's World"
  WriteRegStr HKCU "${KEY}" DisplayIcon "$INSTDIR\Kalebs World.exe"
  WriteRegStr HKCU "${KEY}" UninstallString '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "${KEY}" QuietUninstallString '"$INSTDIR\Uninstall.exe" /S'
  WriteRegDWORD HKCU "${KEY}" NoModify 1
  WriteRegDWORD HKCU "${KEY}" NoRepair 1
SectionEnd
Section Uninstall
  !insertmacro STOP
  Delete "$DESKTOP\Kaleb's World.lnk"
  Delete "$SMPROGRAMS\Kaleb's World.lnk"
  IfFileExists "$INSTDIR\Kalebs World.exe" 0 +2
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
