$root = 'C:\Users\username\Desktop\CLAUDE USE THIS\roblox animation'
Copy-Item 'C:\Users\username\.claude\projects\C--Users-tusha-Desktop-CLAUDE-USE-THIS\c0040f01-2f34-464a-aa9c-a9824e9c1794\tool-results\mcp-hearthbot-blob-1792897366607-qn68w8.wav' "$root\refs\gneef_reference.wav" -Force
python "$root\tools\labels.py"
ffprobe -v error -show_entries stream=sample_rate,channels:format=duration -of default=nw=1 "$root\refs\gneef_reference.wav" *> "$root\tools\audio_info.txt"
