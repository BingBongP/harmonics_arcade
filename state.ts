namespace Harmonics {
    export const SCREEN_W = 160
    export const SCREEN_H = 120

    // The original prototype used a 960 x 540 canvas. These scale factors
    // translate its room layout into MakeCode Arcade's 160 x 120 screen.
    export const SCALE_X = 1 / 6
    export const SCALE_Y = 1 / 4.5

    export interface Rect {
        x: number
        y: number
        w: number
        h: number
    }

    export let gameState = "menu"
    export let analyticsConsent = false
    export let selectedMode = 1
    export let mode = 1
    export let activePlayer = 0
    export let roomIndex = 0

    export let moodIndex = -1
    export let preMood = -1
    export let endMoodIndex = 0
    export let soundEnabled = true

    export let fogProgress = 0
    export let breathClock = 0
    export let lastBreathTime = -9
    export let exitTimer = 0

    export let backgroundImage: Image = null

    export let playerSprites: Sprite[] = []
    export let playerX: number[] = []
    export let playerY: number[] = []
    export let playerVY: number[] = []
    export let playerOnGround: boolean[] = []
    export let playerHolding: boolean[] = []
    export let playerFacing: number[] = []

    export const PLAYER_W = 5
    export const PLAYER_H = 9
    export const PLAYER_GRAVITY = 333

    export let coreSprite: Sprite = null
    export let coreType = ""
    export let coreX = 0
    export let coreY = 0
    export let coreVY = 0
    export let coreHeldBy = -1
    export let corePlaced = false

    export let basePlatforms: Rect[] = []
    export let floatingPlatforms: Rect[] = []
    export let gateRect: Rect = { x: 0, y: 0, w: 0, h: 0 }
    export let gateStyle = ""
    export let plateRect: Rect = { x: 0, y: 0, w: 0, h: 0 }
    export let exitRect: Rect = { x: 0, y: 0, w: 0, h: 0 }

    export let lastTick = 0

    export function clamp(value: number, low: number, high: number): number {
        return Math.max(low, Math.min(high, value))
    }

    export function roomName(index: number): string {
        if (index == 0) return "BREATHE"
        if (index == 1) return "WEIGHT"
        return "SPARK"
    }

    export function roomHintOne(index: number): string {
        if (index == 0) return "HOLD B: IN  LET GO: OUT"
        if (index == 1) return "HEAVY CORE SLOWS YOU DOWN"
        return "SPARK CORE SPEEDS YOU UP"
    }

    export function roomHintTwo(index: number): string {
        if (index == 0) return "CLEAR FOG TO SEE THE PATH"
        if (index == 1) return "PASS THE CORE TO THE PLATE"
        return "PLACE CORE TO GROW BRIDGE"
    }

    // ---- Scoring & analytics ----
    // Room score: ROOM_CLEAR_POINTS + speed bonus + core-pass bonus - restart penalty.
    export const ROOM_CLEAR_POINTS = 100
    export const SPEED_BONUS_SECONDS = 60
    export const PASS_POINTS = 5
    export const MAX_PASS_BONUS_PER_ROOM = 3
    export const RESTART_PENALTY = 10

    export let score = 0
    export let roomsCleared = 0
    export let restartCount = 0
    export let corePasses = 0
    export let roomRestarts = 0
    export let roomPasses = 0
    export let roomStartMillis = 0
    export let runStartMillis = 0
    export let roomSecondsLog: number[] = []
    export let roomPointsLog: number[] = []
    export let roomRestartsLog: number[] = []
    export let roomPassesLog: number[] = []

    function readStat(key: string): number {
        return settings.exists(key) ? settings.readNumber(key) : 0
    }

    export function startScoring(): void {
        score = 0
        roomsCleared = 0
        restartCount = 0
        corePasses = 0
        roomRestarts = 0
        roomPasses = 0
        runStartMillis = control.millis()
        roomStartMillis = runStartMillis
        roomSecondsLog = []
        roomPointsLog = []
        roomRestartsLog = []
        roomPassesLog = []
        if (analyticsConsent) {
            settings.writeNumber("stats_gamesStarted", readStat("stats_gamesStarted") + 1)
        }
    }

    export function recordRestart(): void {
        restartCount++
        roomRestarts++
    }

    export function recordCorePass(): void {
        corePasses++
        roomPasses++
    }

    export function recordRoomClear(): void {
        let seconds = Math.idiv(control.millis() - roomStartMillis, 1000)
        let points = ROOM_CLEAR_POINTS
            + Math.max(0, SPEED_BONUS_SECONDS - seconds)
            + PASS_POINTS * Math.min(roomPasses, MAX_PASS_BONUS_PER_ROOM)
            - RESTART_PENALTY * roomRestarts
        score += Math.max(0, points)
        roomSecondsLog.push(seconds)
        roomPointsLog.push(Math.max(0, points))
        roomRestartsLog.push(roomRestarts)
        roomPassesLog.push(roomPasses)
        roomsCleared++
        roomRestarts = 0
        roomPasses = 0
        roomStartMillis = control.millis()
    }

    // Saves a summary of the finished run. Only runs if the player agreed to analytics.
    export function saveRunAnalytics(): void {
        if (!analyticsConsent) return
        let seconds = Math.idiv(control.millis() - runStartMillis, 1000)
        settings.writeNumber("stats_gamesCompleted", readStat("stats_gamesCompleted") + 1)
        settings.writeNumber("stats_bestScore", Math.max(readStat("stats_bestScore"), score))
        settings.writeNumber("stats_lastScore", score)
        settings.writeNumber("stats_lastSeconds", seconds)
        settings.writeNumber("stats_lastRestarts", restartCount)
        settings.writeNumber("stats_lastCorePasses", corePasses)
        settings.writeNumber("stats_lastMode", mode)
        settings.writeNumber("stats_lastStartMood", preMood)
    }

    // Prints the finished run to the console (simulator console / browser dev tools).
    export function printRunStats(): void {
        let seconds = Math.idiv(control.millis() - runStartMillis, 1000)
        console.log("===== HARMONICS: RUN STATS =====")
        console.log("Mode: " + (mode == 1 ? "Solo" : "Two players"))
        console.log("Final score: " + score)
        console.log("Total time: " + seconds + "s")
        console.log("Rooms cleared: " + roomsCleared + "/3")
        console.log("Restarts: " + restartCount)
        console.log("Core passes: " + corePasses)
        console.log("Start mood: " + moodName(preMood))
        for (let i = 0; i < roomPointsLog.length; i++) {
            console.log("Room " + (i + 1) + " (" + roomName(i) + "): " + roomPointsLog[i] + " pts, " +
                roomSecondsLog[i] + "s, " + roomRestartsLog[i] + " restarts, " + roomPassesLog[i] + " passes")
        }
        console.log("Analytics saved: " + (analyticsConsent ? "yes" : "no (player declined)"))
    }

    export function recordEndMood(mood: number): void {
        console.log("End mood: " + moodName(mood) + " (start: " + moodName(preMood) + ")")
        if (!analyticsConsent) return
        settings.writeNumber("stats_lastEndMood", mood)
    }

    export function moodName(index: number): string {
        if (index < 0) return "SKIP"
        if (index == 0) return "SETTLED"
        if (index == 1) return "TENSE"
        return "OVERWHELMED"
    }
}