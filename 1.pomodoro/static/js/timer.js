(() => {
    'use strict';

    // ===== 定数 =====
    const WORK_MINUTES = 25;
    const BREAK_MINUTES = 5;
    const WORK_SECONDS = WORK_MINUTES * 60;
    const BREAK_SECONDS = BREAK_MINUTES * 60;
    const CIRCUMFERENCE = 2 * Math.PI * 88; // SVG circle r=88

    // ===== DOM要素 =====
    const timerDisplay = document.getElementById('timerDisplay');
    const statusEl = document.getElementById('status');
    const startBtn = document.getElementById('startBtn');
    const resetBtn = document.getElementById('resetBtn');
    const progressCircle = document.getElementById('progress');
    const sessionCountEl = document.getElementById('sessionCount');
    const totalTimeEl = document.getElementById('totalTime');

    // ===== 状態 =====
    let timeLeft = WORK_SECONDS;
    let totalSeconds = WORK_SECONDS;
    let isRunning = false;
    let intervalId = null;
    let mode = 'work'; // 'work' | 'break'

    // ===== 初期化 =====
    function init() {
        updateDisplay();
        updateProgress();
        loadStats();
        requestNotificationPermission();

        startBtn.addEventListener('click', toggleTimer);
        resetBtn.addEventListener('click', resetTimer);
    }

    // ===== タイマー表示更新 =====
    function updateDisplay() {
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        const text = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        timerDisplay.textContent = text;
        document.title = `${text} - ポモドーロタイマー`;
    }

    // ===== プログレスリング更新 =====
    function updateProgress() {
        const fraction = timeLeft / totalSeconds;
        const offset = CIRCUMFERENCE * (1 - fraction);
        progressCircle.style.strokeDashoffset = offset;
    }

    // ===== 開始/一時停止 =====
    function toggleTimer() {
        if (isRunning) {
            pauseTimer();
        } else {
            startTimer();
        }
    }

    function startTimer() {
        isRunning = true;
        startBtn.textContent = '停止';
        intervalId = setInterval(tick, 1000);
    }

    function pauseTimer() {
        isRunning = false;
        startBtn.textContent = '開始';
        clearInterval(intervalId);
        intervalId = null;
    }

    // ===== 毎秒のtick =====
    function tick() {
        timeLeft--;
        if (timeLeft < 0) {
            clearInterval(intervalId);
            intervalId = null;
            isRunning = false;
            onTimerComplete();
            return;
        }
        updateDisplay();
        updateProgress();
    }

    // ===== タイマー完了 =====
    function onTimerComplete() {
        playSound(mode === 'work' ? 'work-done' : 'break-done');

        if (mode === 'work') {
            updateStats();
            sendNotification('作業完了！', '休憩を始めましょう 🎉');
            switchMode('break');
        } else {
            sendNotification('休憩終了！', '作業を再開しましょう 💪');
            switchMode('work');
        }

        // 自動開始
        startTimer();
    }

    // ===== モード切替 =====
    function switchMode(newMode) {
        mode = newMode;
        if (mode === 'work') {
            timeLeft = WORK_SECONDS;
            totalSeconds = WORK_SECONDS;
            statusEl.textContent = '作業中';
            progressCircle.style.stroke = '#5B4DC7';
        } else {
            timeLeft = BREAK_SECONDS;
            totalSeconds = BREAK_SECONDS;
            statusEl.textContent = '休憩中';
            progressCircle.style.stroke = '#10B981';
        }
        startBtn.textContent = '開始';
        updateDisplay();
        updateProgress();
    }

    // ===== リセット =====
    function resetTimer() {
        pauseTimer();
        switchMode('work');
    }

    // ===== 統計 (localStorage) =====
    function getTodayKey() {
        return new Date().toISOString().slice(0, 10);
    }

    function loadStats() {
        const key = getTodayKey();
        const raw = localStorage.getItem('pomodoro_stats');
        if (raw) {
            try {
                const data = JSON.parse(raw);
                if (data.date === key) {
                    renderStats(data.sessions, data.totalMinutes);
                    return;
                }
            } catch (e) { /* ignore */ }
        }
        renderStats(0, 0);
    }

    function updateStats() {
        const key = getTodayKey();
        let sessions = 0;
        let totalMinutes = 0;
        const raw = localStorage.getItem('pomodoro_stats');
        if (raw) {
            try {
                const data = JSON.parse(raw);
                if (data.date === key) {
                    sessions = data.sessions;
                    totalMinutes = data.totalMinutes;
                }
            } catch (e) { /* ignore */ }
        }
        sessions += 1;
        totalMinutes += WORK_MINUTES;
        localStorage.setItem('pomodoro_stats', JSON.stringify({
            date: key,
            sessions: sessions,
            totalMinutes: totalMinutes
        }));
        renderStats(sessions, totalMinutes);
    }

    function renderStats(sessions, totalMinutes) {
        sessionCountEl.textContent = sessions;
        if (totalMinutes < 60) {
            totalTimeEl.textContent = `${totalMinutes}分`;
        } else {
            const h = Math.floor(totalMinutes / 60);
            const m = totalMinutes % 60;
            totalTimeEl.textContent = m > 0 ? `${h}時間${m}分` : `${h}時間`;
        }
    }

    // ===== ブラウザ通知 =====
    function requestNotificationPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }

    function sendNotification(title, body) {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(title, { body: body, icon: '/static/favicon.ico' });
        }
    }

    // ===== サウンド通知 (Web Audio API) =====
    function playSound(type) {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            if (type === 'work-done') {
                // 高い2音（ピンポン）
                beep(ctx, 880, 0, 0.15);
                beep(ctx, 1100, 0.2, 0.15);
                beep(ctx, 880, 0.4, 0.15);
            } else {
                // 低い1音（ポーン）
                beep(ctx, 660, 0, 0.3);
            }
        } catch (e) { /* Audio not supported */ }
    }

    function beep(ctx, frequency, startTime, duration) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.frequency.value = frequency;
        osc.type = 'sine';
        gain.gain.setValueAtTime(0.3, ctx.currentTime + startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startTime + duration);

        osc.start(ctx.currentTime + startTime);
        osc.stop(ctx.currentTime + startTime + duration + 0.01);
    }

    // ===== 起動 =====
    init();
})();
