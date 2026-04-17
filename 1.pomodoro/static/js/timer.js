// ===== 純粋関数（テスト可能） =====
const PomodoroUtils = (() => {
    'use strict';

    const WORK_MINUTES = 25;
    const BREAK_MINUTES = 5;
    const WORK_SECONDS = WORK_MINUTES * 60;
    const BREAK_SECONDS = BREAK_MINUTES * 60;
    const CIRCUMFERENCE = 2 * Math.PI * 88; // SVG circle r=88

    function formatTime(totalSeconds) {
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }

    function calculateProgressOffset(timeLeft, totalSeconds) {
        const fraction = timeLeft / totalSeconds;
        return CIRCUMFERENCE * (1 - fraction);
    }

    function formatTotalTime(totalMinutes) {
        if (totalMinutes < 60) {
            return `${totalMinutes}分`;
        }
        const h = Math.floor(totalMinutes / 60);
        const m = totalMinutes % 60;
        return m > 0 ? `${h}時間${m}分` : `${h}時間`;
    }

    function getTodayKey() {
        return new Date().toISOString().slice(0, 10);
    }

    function parseStats(raw, todayKey) {
        if (raw) {
            try {
                const data = JSON.parse(raw);
                if (data.date === todayKey) {
                    return { sessions: data.sessions, totalMinutes: data.totalMinutes };
                }
            } catch (e) { /* ignore */ }
        }
        return { sessions: 0, totalMinutes: 0 };
    }

    function buildUpdatedStats(currentStats, workMinutes, todayKey) {
        return {
            date: todayKey,
            sessions: currentStats.sessions + 1,
            totalMinutes: currentStats.totalMinutes + workMinutes
        };
    }

    function getModeConfig(mode) {
        if (mode === 'work') {
            return {
                timeLeft: WORK_SECONDS,
                totalSeconds: WORK_SECONDS,
                statusText: '作業中',
                strokeColor: '#5B4DC7'
            };
        }
        return {
            timeLeft: BREAK_SECONDS,
            totalSeconds: BREAK_SECONDS,
            statusText: '休憩中',
            strokeColor: '#10B981'
        };
    }

    return {
        WORK_MINUTES,
        BREAK_MINUTES,
        WORK_SECONDS,
        BREAK_SECONDS,
        CIRCUMFERENCE,
        formatTime,
        calculateProgressOffset,
        formatTotalTime,
        getTodayKey,
        parseStats,
        buildUpdatedStats,
        getModeConfig
    };
})();

// ===== ブラウザ実行用（DOM依存） =====
if (typeof document !== 'undefined' && document.getElementById('timerDisplay')) {
    (() => {
        'use strict';

        const {
            WORK_MINUTES, WORK_SECONDS, CIRCUMFERENCE,
            formatTime, calculateProgressOffset, formatTotalTime,
            getTodayKey, parseStats, buildUpdatedStats, getModeConfig
        } = PomodoroUtils;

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
            const text = formatTime(timeLeft);
            timerDisplay.textContent = text;
            document.title = `${text} - ポモドーロタイマー`;
        }

        // ===== プログレスリング更新 =====
        function updateProgress() {
            const offset = calculateProgressOffset(timeLeft, totalSeconds);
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
            const config = getModeConfig(newMode);
            timeLeft = config.timeLeft;
            totalSeconds = config.totalSeconds;
            statusEl.textContent = config.statusText;
            progressCircle.style.stroke = config.strokeColor;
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
        function loadStats() {
            const key = getTodayKey();
            const raw = localStorage.getItem('pomodoro_stats');
            const stats = parseStats(raw, key);
            renderStats(stats.sessions, stats.totalMinutes);
        }

        function updateStats() {
            const key = getTodayKey();
            const raw = localStorage.getItem('pomodoro_stats');
            const current = parseStats(raw, key);
            const updated = buildUpdatedStats(current, WORK_MINUTES, key);
            localStorage.setItem('pomodoro_stats', JSON.stringify(updated));
            renderStats(updated.sessions, updated.totalMinutes);
        }

        function renderStats(sessions, totalMinutes) {
            sessionCountEl.textContent = sessions;
            totalTimeEl.textContent = formatTotalTime(totalMinutes);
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
                    beep(ctx, 880, 0, 0.15);
                    beep(ctx, 1100, 0.2, 0.15);
                    beep(ctx, 880, 0.4, 0.15);
                } else {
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
}

// ===== Node.js テスト用エクスポート =====
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PomodoroUtils;
}
