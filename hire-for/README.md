# Hire for this

Open a message’s ⋯ menu and choose **Hire for this**. The new worker form starts with an editable
prompt pointing at the message by number. Pick a floor, adjust the hire as usual and press Start.
The conversation stays in place. A dismissible notice names the worker once it leaves the booting state
or reports a failed start.

The command requires tower API 2.%NEXT:tower% and uses the renderer’s own hire dialog on renderers with message menus, including the tower page
and Tower 3D. Messages have no floor of their own. The form offers the floor picker and the standard
hire fields. Start and stay keeps the form open and starts a separate watch for each worker.

The notice follows the live board in the tab where you hired the worker. Closing or reloading that tab
ends the watch.
