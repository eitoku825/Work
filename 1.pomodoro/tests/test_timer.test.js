const PomodoroUtils = require('../static/js/timer');

describe('PomodoroUtils', () => {

    // ===== 定数テスト =====
    describe('定数', () => {
        test('作業時間は25分', () => {
            expect(PomodoroUtils.WORK_MINUTES).toBe(25);
        });

        test('休憩時間は5分', () => {
            expect(PomodoroUtils.BREAK_MINUTES).toBe(5);
        });

        test('作業秒数は1500秒', () => {
            expect(PomodoroUtils.WORK_SECONDS).toBe(1500);
        });

        test('休憩秒数は300秒', () => {
            expect(PomodoroUtils.BREAK_SECONDS).toBe(300);
        });

        test('CIRCUMFERENCEはr=88の円周', () => {
            expect(PomodoroUtils.CIRCUMFERENCE).toBeCloseTo(2 * Math.PI * 88, 5);
        });
    });

    // ===== formatTime テスト =====
    describe('formatTime', () => {
        test('25分 → "25:00"', () => {
            expect(PomodoroUtils.formatTime(1500)).toBe('25:00');
        });

        test('0秒 → "00:00"', () => {
            expect(PomodoroUtils.formatTime(0)).toBe('00:00');
        });

        test('5分 → "05:00"', () => {
            expect(PomodoroUtils.formatTime(300)).toBe('05:00');
        });

        test('1分30秒 → "01:30"', () => {
            expect(PomodoroUtils.formatTime(90)).toBe('01:30');
        });

        test('9秒 → "00:09"（ゼロ埋め）', () => {
            expect(PomodoroUtils.formatTime(9)).toBe('00:09');
        });

        test('59分59秒 → "59:59"', () => {
            expect(PomodoroUtils.formatTime(3599)).toBe('59:59');
        });

        test('24分59秒 → "24:59"', () => {
            expect(PomodoroUtils.formatTime(1499)).toBe('24:59');
        });
    });

    // ===== calculateProgressOffset テスト =====
    describe('calculateProgressOffset', () => {
        const C = PomodoroUtils.CIRCUMFERENCE;

        test('残り時間が全体と同じならオフセット0', () => {
            expect(PomodoroUtils.calculateProgressOffset(1500, 1500)).toBeCloseTo(0, 5);
        });

        test('残り時間0ならオフセットが円周全体', () => {
            expect(PomodoroUtils.calculateProgressOffset(0, 1500)).toBeCloseTo(C, 5);
        });

        test('半分経過ならオフセットが円周の半分', () => {
            expect(PomodoroUtils.calculateProgressOffset(750, 1500)).toBeCloseTo(C / 2, 5);
        });

        test('25%経過ならオフセットが円周の25%', () => {
            expect(PomodoroUtils.calculateProgressOffset(1125, 1500)).toBeCloseTo(C * 0.25, 5);
        });

        test('休憩モード（300秒中150秒）', () => {
            expect(PomodoroUtils.calculateProgressOffset(150, 300)).toBeCloseTo(C / 2, 5);
        });
    });

    // ===== formatTotalTime テスト =====
    describe('formatTotalTime', () => {
        test('0分 → "0分"', () => {
            expect(PomodoroUtils.formatTotalTime(0)).toBe('0分');
        });

        test('25分 → "25分"', () => {
            expect(PomodoroUtils.formatTotalTime(25)).toBe('25分');
        });

        test('59分 → "59分"', () => {
            expect(PomodoroUtils.formatTotalTime(59)).toBe('59分');
        });

        test('60分 → "1時間"', () => {
            expect(PomodoroUtils.formatTotalTime(60)).toBe('1時間');
        });

        test('75分 → "1時間15分"', () => {
            expect(PomodoroUtils.formatTotalTime(75)).toBe('1時間15分');
        });

        test('100分 → "1時間40分"', () => {
            expect(PomodoroUtils.formatTotalTime(100)).toBe('1時間40分');
        });

        test('120分 → "2時間"', () => {
            expect(PomodoroUtils.formatTotalTime(120)).toBe('2時間');
        });

        test('150分 → "2時間30分"', () => {
            expect(PomodoroUtils.formatTotalTime(150)).toBe('2時間30分');
        });
    });

    // ===== getTodayKey テスト =====
    describe('getTodayKey', () => {
        test('YYYY-MM-DD形式の文字列を返す', () => {
            const key = PomodoroUtils.getTodayKey();
            expect(key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        });

        test('今日の日付と一致する', () => {
            const key = PomodoroUtils.getTodayKey();
            const expected = new Date().toISOString().slice(0, 10);
            expect(key).toBe(expected);
        });
    });

    // ===== parseStats テスト =====
    describe('parseStats', () => {
        const today = '2026-04-17';

        test('nullの場合デフォルト値を返す', () => {
            expect(PomodoroUtils.parseStats(null, today)).toEqual({
                sessions: 0,
                totalMinutes: 0
            });
        });

        test('空文字の場合デフォルト値を返す', () => {
            expect(PomodoroUtils.parseStats('', today)).toEqual({
                sessions: 0,
                totalMinutes: 0
            });
        });

        test('不正なJSONの場合デフォルト値を返す', () => {
            expect(PomodoroUtils.parseStats('invalid json', today)).toEqual({
                sessions: 0,
                totalMinutes: 0
            });
        });

        test('異なる日付の場合デフォルト値を返す', () => {
            const raw = JSON.stringify({ date: '2026-04-16', sessions: 3, totalMinutes: 75 });
            expect(PomodoroUtils.parseStats(raw, today)).toEqual({
                sessions: 0,
                totalMinutes: 0
            });
        });

        test('同じ日付の場合、保存されたデータを返す', () => {
            const raw = JSON.stringify({ date: today, sessions: 4, totalMinutes: 100 });
            expect(PomodoroUtils.parseStats(raw, today)).toEqual({
                sessions: 4,
                totalMinutes: 100
            });
        });

        test('セッション0・時間0の場合も正しく返す', () => {
            const raw = JSON.stringify({ date: today, sessions: 0, totalMinutes: 0 });
            expect(PomodoroUtils.parseStats(raw, today)).toEqual({
                sessions: 0,
                totalMinutes: 0
            });
        });
    });

    // ===== buildUpdatedStats テスト =====
    describe('buildUpdatedStats', () => {
        const today = '2026-04-17';

        test('初回セッション完了', () => {
            const current = { sessions: 0, totalMinutes: 0 };
            const result = PomodoroUtils.buildUpdatedStats(current, 25, today);
            expect(result).toEqual({
                date: today,
                sessions: 1,
                totalMinutes: 25
            });
        });

        test('既存データに追加', () => {
            const current = { sessions: 3, totalMinutes: 75 };
            const result = PomodoroUtils.buildUpdatedStats(current, 25, today);
            expect(result).toEqual({
                date: today,
                sessions: 4,
                totalMinutes: 100
            });
        });

        test('元のオブジェクトを変更しない', () => {
            const current = { sessions: 2, totalMinutes: 50 };
            PomodoroUtils.buildUpdatedStats(current, 25, today);
            expect(current.sessions).toBe(2);
            expect(current.totalMinutes).toBe(50);
        });
    });

    // ===== getModeConfig テスト =====
    describe('getModeConfig', () => {
        test('workモードの設定', () => {
            const config = PomodoroUtils.getModeConfig('work');
            expect(config.timeLeft).toBe(1500);
            expect(config.totalSeconds).toBe(1500);
            expect(config.statusText).toBe('作業中');
            expect(config.strokeColor).toBe('#5B4DC7');
        });

        test('breakモードの設定', () => {
            const config = PomodoroUtils.getModeConfig('break');
            expect(config.timeLeft).toBe(300);
            expect(config.totalSeconds).toBe(300);
            expect(config.statusText).toBe('休憩中');
            expect(config.strokeColor).toBe('#10B981');
        });

        test('不明なモードはbreakと同じ設定を返す', () => {
            const config = PomodoroUtils.getModeConfig('unknown');
            expect(config.timeLeft).toBe(300);
        });
    });
});
