# Testing workflow (plain-English version)

Your Kairu app now has two copies, and neither talks to the other:

- **Live app** — the one you use every day.
  Folder: `kairu-todo-test/app` · Address: http://127.0.0.1:8765/todo/
  Icon: **Kairu**
- **Testing app** — the playground where new changes are tried first.
  Folder: `kairu-todo-testing/app` · Address: http://127.0.0.1:8766/todo/
  Icon: **Kairu Testing**

Testing has its **own separate data** (its web address/port is
different, so the browser keeps its tasks/sessions apart). Trying
things in Testing can never mess up your Live app or its data.

## How a change travels

1. I make the change **only in the Testing folder**.
2. I rebuild Testing and we test it at http://127.0.0.1:8766/todo/
   (click the **Kairu Testing** icon — it starts itself).
3. If something's wrong, we fix it in Testing, or throw the change away.
4. When you say **"push it"** or **"apply to main"** (both mean the
   same thing), I copy that tested change into the Live app,
   rebuild Live, and save a new checkpoint.
5. "Push" / "apply to main" only means *promote Testing → Live on
   this computer*. Nothing is published on the internet.

## Save-points (undo history)

Both copies are tracked with Git save-points (called commits).
The first checkpoint is *"Working full local Kairu app (live v1)"*.
If a future change breaks something and we already pushed it, we can
restore Live to any earlier checkpoint. You never need to use Git
yourself — just tell me what you want in normal words.
