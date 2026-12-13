-- own notes list, newest meeting first
CREATE INDEX notes_user_meeting_idx ON notes (user_id, meeting_at DESC);

-- "shared with me" lookups go by recipient; the primary key starts with note_id
CREATE INDEX note_shares_user_idx ON note_shares (user_id);

-- trash list, most recently trashed first
CREATE INDEX trash_user_created_idx ON trash (user_id, created_at DESC);
