# LockIn Material You

A fully local, personal version of the LockIn productivity app
(Todo, Kanban, Focus timer, Review, Analytics, Challenges, Settings).
No account and no internet are needed while using it. Tasks and
sessions are saved only in the browser on the device you use —
a fresh copy always starts empty.

## Use it on your own device (after `git clone`)

You need Python installed once (from python.org, or your Linux
package manager). LockIn itself needs no packages.

- **Linux / Mac:** run `./install.sh` once, then click the
  **LockIn Material You** shortcut on your Desktop.
- **Windows:** double-click `install.bat` once, then click the
  **LockIn Material You** shortcut on your Desktop.

Prefer no shortcut? Run `./start-lockin.sh` (Linux/Mac) or
double-click `start-lockin.bat` (Windows). The app opens at
http://127.0.0.1:8767/todo/

Keep using the same browser and the same address (`8767`) —
that is where this device keeps your tasks. Changing the port
looks like a new, empty app.

## Removing it from a device

Run `./uninstall.sh` (Linux/Mac) or double-click `uninstall.bat`
(Windows) in the cloned folder. It removes the Desktop shortcut,
stops this clone's tiny server, and asks before deleting the
cloned folder. Python is left installed, GitHub is not touched,
and browser-saved tasks are only erased if you also clear the
browser's site data for `127.0.0.1:8767`.

## Updating

Run `git pull`, then run the installer again
(`./install.sh` or `install.bat`) so `app/dist` is rebuilt
from the new `app/src`. Your browser data is not in the files,
so updating the files does not erase your tasks.

## For developers

`app/build.mjs` simply copies `app/src` to `app/dist`
(`npm run build` if Node.js is available). `app/dist` is
generated output and is not stored in git, which is why the
installer above creates it after cloning.
