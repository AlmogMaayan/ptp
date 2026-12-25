# TL;DR

When ptp finishes a step, it saves a small note about how the step went.  These notes are called stage records.

Today each AI helper writes that note by hand.  It often writes a little throwaway program just to save it safely.  That wastes time, and some old notes came out in the wrong form.

This change adds one ready-made tool that saves the note.  The helper only says what the note should contain.  The tool adds the time, checks the content and saves the file safely.  If something goes wrong, the old note stays as it was.

Five kinds of notes use the tool from now on: the ones for applying, archiving, re-cutting, brainstorming and planning.  The notes about reviews still work the old way.

Nothing changes in what the notes say or when they are saved.
