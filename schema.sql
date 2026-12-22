CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS game (id INTEGER PRIMARY KEY, state TEXT NOT NULL, v INTEGER NOT NULL, at INTEGER NOT NULL);
INSERT OR IGNORE INTO settings VALUES ('key', lower(hex(randomblob(12))));
INSERT OR IGNORE INTO game VALUES (1, '{"phase":"lobby","seats":[null,null,null,null],"pos":[[-1,-1,-1,-1],[-1,-1,-1,-1],[-1,-1,-1,-1],[-1,-1,-1,-1]],"turn":0,"die":0,"win":null,"last":""}', 0, 0);
