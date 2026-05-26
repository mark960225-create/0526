# 步驟二：匯入套件
import cv2
import mediapipe as mp
import numpy as np

# 步驟三：初始化 MediaPipe Pose 解決方案
mp_pose = mp.solutions.pose
mp_drawing = mp.solutions.drawing_utils

# 步驟四：建立 Pose 物件（關鍵參數設定）
pose = mp_pose.Pose(
 static_image_mode=False, # False = 連續視訊串流模式
 model_complexity=1, # 0=輕量, 1=標準, 2=高精度
 smooth_landmarks=True, # 啟用關鍵點平滑化
 min_detection_confidence=0.5, # 初始偵測信心閾值
 min_tracking_confidence=0.5 # 持續追蹤信心閾值
)

print("MediaPipe Pose 初始化完成！")