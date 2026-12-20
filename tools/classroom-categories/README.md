# Set Classroom grade categories

Google Classroom lets an app read an assignment's grade category but not set it, so Pixel Trail
cannot do this itself. This small Chrome extension does the clicking for you, on Classroom's own
edit page, signed in as you.

It was written without access to Classroom's page and has not been run on real Classroom. Try it
on ONE assignment first and look at the result.

1. Unzip this folder somewhere you will keep it.
2. In Chrome open `chrome://extensions`, turn on **Developer mode**, press **Load unpacked** and
   choose the folder. (A school-managed Chrome may not allow this.)
3. In Pixel Trail press **Check grade categories**, then **Copy the links**.
4. Open classroom.google.com in a tab, press the extension's icon, paste the links, check the
   category name, press **Start**. Leave that tab alone while it works.
5. The log in the pop-up says OK, SKIP or STOPPED for each one. Press **Stop** at any time.

It only ever presses: the assignment's Edit, the Grade category drop-down, the category you
named, and Save. If it cannot find one of those it stops and says which.
