# Renders video/final/FloodShield_AI_Competition_Demo.mp4 from video/raw/*.webm. Run from the repo root.
# Needs: ffmpeg + ffprobe on PATH, Python with pymupdf and pillow, Windows SAPI voice "Microsoft Zira Desktop".
python video/scripts/render_video.py
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_name,width,height,r_frame_rate -of default=nw=1 video/final/FloodShield_AI_Competition_Demo.mp4
