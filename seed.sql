INSERT OR IGNORE INTO users (id, email, plan) VALUES (1, 'demo@m16.wtf', 'free');

INSERT OR IGNORE INTO profiles (id, user_id, username, display_name, bio, theme)
VALUES (1, 1, 'demo', 'Demo', 'Premier profil de test sur m16.wtf',
        '{"bg":"#0b0b0f","text":"#f2f2f5","accent":"#ff3b5c"}');

INSERT OR IGNORE INTO links (id, profile_id, type, label, url, position) VALUES
  (1, 1, 'custom', 'Mon site', 'https://example.com', 0),
  (2, 1, 'custom', 'GitHub', 'https://github.com', 1);
