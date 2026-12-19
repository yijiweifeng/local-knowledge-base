/*
 * 升级安装自定义逻辑（经 electron-builder.yml 的 nsis.include 注入，
 * 该头部会同时拼进安装包与卸载器的编译脚本）。
 *
 * 通过定义 customCheckAppRunning 宏覆盖 electron-builder 内置的
 * CHECK_APP_RUNNING 检测（allowOnlyOneInstallerInstance.nsh），把默认英文
 * 提示换成中文弹窗：安装开始时若旧版应用仍在运行，先弹窗提醒——
 * 用户点「确定」后自动结束旧进程再继续升级，点「取消」中止安装，
 * 避免文件占用导致升级失败或新旧文件混杂。
 *
 * 说明：
 * - 检测方式与内置 per-user 方案一致：tasklist 按当前用户名过滤，
 *   只匹配 LocalKnowledgeBase.exe，不会误伤其他进程；
 * - 卸载器编译中该宏仅在静默卸载（/S）时被调用，/SD IDOK 保证不阻塞；
 * - 不依赖内置宏的内部变量（定义本宏后内置的 Var pid/GetProcessInfo 不再注入）。
 */

!macro customCheckAppRunning
  ; 0 = 找到运行中的旧版进程；非 0 = 未运行
  nsExec::Exec `%SYSTEMROOT%\System32\cmd.exe /c tasklist /FI "USERNAME eq %USERNAME%" /FI "IMAGENAME eq ${APP_EXECUTABLE_FILENAME}" /FO csv | %SYSTEMROOT%\System32\find.exe "${APP_EXECUTABLE_FILENAME}"`
  Pop $R0
  ${if} $R0 == 0
    ; 先提醒：确定=自动关闭并继续；取消=中止操作（静默安装默认走确定）
    MessageBox MB_OKCANCEL|MB_ICONEXCLAMATION|MB_TOPMOST "「本地知识库」升级提示$\n$\n检测到应用正在运行，继续前需要先关闭该程序。$\n$\n点击「确定」：自动关闭应用并继续升级$\n点击「取消」：中止本次安装" /SD IDOK IDOK kbAppClose
    Quit

    kbAppClose:
      DetailPrint `Closing running "${PRODUCT_NAME}"...`
      ; 先温和结束（应用有机会正常退出），等待后再复查
      nsExec::Exec `%SYSTEMROOT%\System32\cmd.exe /c taskkill /im "${APP_EXECUTABLE_FILENAME}" /fi "USERNAME eq %USERNAME%" /t`
      Sleep 1500
      nsExec::Exec `%SYSTEMROOT%\System32\cmd.exe /c tasklist /FI "USERNAME eq %USERNAME%" /FI "IMAGENAME eq ${APP_EXECUTABLE_FILENAME}" /FO csv | %SYSTEMROOT%\System32\find.exe "${APP_EXECUTABLE_FILENAME}"`
      Pop $R0
      ${if} $R0 == 0
        ; 仍未退出则强制结束
        nsExec::Exec `%SYSTEMROOT%\System32\cmd.exe /c taskkill /f /im "${APP_EXECUTABLE_FILENAME}" /fi "USERNAME eq %USERNAME%" /t`
        Sleep 1500
        nsExec::Exec `%SYSTEMROOT%\System32\cmd.exe /c tasklist /FI "USERNAME eq %USERNAME%" /FI "IMAGENAME eq ${APP_EXECUTABLE_FILENAME}" /FO csv | %SYSTEMROOT%\System32\find.exe "${APP_EXECUTABLE_FILENAME}"`
        Pop $R0
        ${if} $R0 == 0
          MessageBox MB_OK|MB_ICONSTOP|MB_TOPMOST "「本地知识库」升级提示$\n$\n无法自动关闭正在运行的应用。$\n请手动退出后，重新运行安装程序。" /SD IDOK
          Quit
        ${endif}
      ${endif}
  ${endif}
!macroend