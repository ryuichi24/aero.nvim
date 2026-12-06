vim.opt.rtp:prepend(vim.fn.getcwd())

package.loaded["aero.history"] = { save = function() end, flush = function() end }
package.loaded["aero.fullscreen"] = { bind = function() end }

local api = vim.api
local backend = require("aero.session.backends.terminal")
local buf = api.nvim_create_buf(false, true)
local win = api.nvim_get_current_win()
api.nvim_win_set_buf(win, buf)
local session = { key = "resize", name = "resize", worktree = vim.fn.getcwd() }
local agent = {
	cmd = {
		"python3",
		"-u",
		"-c",
		[[
import os, signal, termios, time
attrs = termios.tcgetattr(1)
attrs[1] &= ~termios.OPOST
termios.tcsetattr(1, termios.TCSANOW, attrs)
def draw(*_):
    size = os.get_terminal_size(1)
    os.write(1, (f"\x1b[2J\x1b[H{size.columns}x{size.lines}\x1b[2;1HABC\nD").encode())
signal.signal(signal.SIGWINCH, draw)
draw()
while True:
    time.sleep(0.01)
]],
	},
}

assert(backend.start(session, win, false, agent, buf, function() end))

local function check_screen()
	local expected = ("%dx%d"):format(api.nvim_win_get_width(win), api.nvim_win_get_height(win))

	assert(
		vim.wait(3000, function()
			local lines = api.nvim_buf_get_lines(buf, 0, -1, false)
			return lines[1] == expected and lines[2] == "ABC" and lines[3] == "   D"
		end, 10),
		"PTY size or raw newline cursor position was corrupted"
	)
end

check_screen()

for _, columns in ipairs({ 65, 100, 75 }) do
	vim.o.columns = columns
	api.nvim_exec_autocmds("VimResized", {})
	api.nvim_exec_autocmds("WinResized", {})
	check_screen()
end

backend.stop(session)
backend.cleanup(buf)
print("terminal resize: passed")
