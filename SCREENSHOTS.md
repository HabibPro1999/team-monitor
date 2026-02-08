# Screenshots Setup

The README.md references screenshot images that need to be uploaded to GitHub.

## Current Placeholder URLs

The README uses these placeholder image URLs:
- `https://github.com/user-attachments/assets/dashboard-activity.png`
- `https://github.com/user-attachments/assets/dashboard-agents.png`
- `https://github.com/user-attachments/assets/dashboard-messages.png`
- `https://github.com/user-attachments/assets/dashboard-tasks.png`
- `https://github.com/user-attachments/assets/dashboard-sessions.png`

## Your Screenshots

Located at:
- `/Users/mohamed/Desktop/Screenshot 2026-02-08 at 19.10.54.png`
- `/Users/mohamed/Desktop/Screenshot 2026-02-08 at 19.10.57.png`
- `/Users/mohamed/Desktop/Screenshot 2026-02-08 at 19.11.07.png`
- `/Users/mohamed/Desktop/Screenshot 2026-02-08 at 19.11.11.png`
- `/Users/mohamed/Desktop/Screenshot 2026-02-08 at 19.11.16.png`

## To Upload Screenshots

**Option 1: Use GitHub's web interface**
1. Go to https://github.com/HabibPro1999/team-monitor
2. Create a new issue
3. Drag and drop each screenshot into the issue description
4. GitHub will upload them and give you URLs like `https://github.com/user-attachments/assets/xyz.png`
5. Copy those URLs
6. Update README.md with the real URLs
7. Close the issue (you just needed it for uploading)

**Option 2: Create a docs/screenshots directory**
1. Create `docs/screenshots/` in the repository
2. Copy your screenshots there with descriptive names:
   - `01-activity-feed.png`
   - `02-agent-panel.png`
   - `03-team-messages.png`
   - `04-task-board.png`
   - `05-session-switcher.png`
3. Update README.md image URLs to:
   - `./docs/screenshots/01-activity-feed.png`
   - etc.

## Quick Find & Replace

After uploading, run these replacements in README.md:

```bash
# Replace with your actual URLs
sed -i '' 's|https://github.com/user-attachments/assets/dashboard-activity.png|YOUR_ACTUAL_URL|g' README.md
sed -i '' 's|https://github.com/user-attachments/assets/dashboard-agents.png|YOUR_ACTUAL_URL|g' README.md
# ... and so on
```
