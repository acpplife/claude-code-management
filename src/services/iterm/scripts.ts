export const SCRIPTS = {
  IS_RUNNING: `
    tell application "System Events"
      return (name of processes) contains "iTerm2"
    end tell
  `,

  GET_ALL_WINDOWS: `
    tell application "iTerm2"
      set windowList to {}
      repeat with w in windows
        set windowInfo to (id of w as text) & "|||" & (name of w)
        set end of windowList to windowInfo
      end repeat
      return windowList
    end tell
  `,

  CREATE_WINDOW: (command: string) => `
    tell application "iTerm2"
      set newWindow to (create window with default profile)
      tell current session of newWindow
        write text "${command}"
      end tell
      return id of newWindow as text
    end tell
  `,

  ACTIVATE_WINDOW: (windowId: string) => `
    tell application "iTerm2"
      repeat with w in windows
        if (id of w as text) is "${windowId}" then
          select w
          activate
          return "true"
        end if
      end repeat
      return "false"
    end tell
  `,

  CLOSE_WINDOW: (windowId: string) => `
    tell application "iTerm2"
      repeat with w in windows
        if (id of w as text) is "${windowId}" then
          close w
          return "true"
        end if
      end repeat
      return "false"
    end tell
  `,
}
