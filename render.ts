namespace Harmonics {
    function addStars(): void {
        for (let i = 0; i < 26; i++) {
            let x = (i * 37 + 11) % SCREEN_W
            let y = (i * 19 + 7) % 70
            backgroundImage.setPixel(x, y, i % 4 == 0 ? 9 : 1)
        }
    }

    function drawMenu(): void {
        backgroundImage.fill(12)
        addStars()
        backgroundImage.fillRect(14, 8, 132, 2, 8)
        printCentered("HARMONICS", 14, 1)
        printCentered("TWO LIGHTS,", 25, 9)
        printCentered("ONE QUIET WORLD", 34, 9)
        backgroundImage.fillRect(22, 45, 116, 1, 9)
        printCentered("MODE: " + (selectedMode == 1 ? "SOLO" : "TWO PLAYERS"), 51, 5)
        printCentered("LEFT / RIGHT: MODE", 61, 1)
        printCentered("MOOD: " + moodName(moodIndex), 73, 9)
        printCentered("UP / DOWN: MOOD", 83, 1)
        printCentered("A: START   B: SOUND", 97, 5)
        printCentered(soundEnabled ? "SOUND ON" : "SOUND OFF", 107, 1)
    }

    function drawPlatform(r: Rect, color: number, thickFloor: boolean): void {
        let height = Math.max(2, Math.round(r.h))
        if (thickFloor) height = Math.max(height, SCREEN_H - Math.round(r.y))
        backgroundImage.fillRect(
            Math.round(r.x), Math.round(r.y),
            Math.max(1, Math.round(r.w)), height, color
        )
        backgroundImage.fillRect(
            Math.round(r.x), Math.round(r.y),
            Math.max(1, Math.round(r.w)), 1, 9
        )
    }

    function drawPortal(): void {
        let x = Math.round(exitRect.x)
        let y = Math.round(exitRect.y)
        backgroundImage.drawRect(x, y, Math.round(exitRect.w), Math.round(exitRect.h), 5)
        backgroundImage.drawRect(x + 2, y + 2, Math.round(exitRect.w) - 4, Math.round(exitRect.h) - 4, 9)
        backgroundImage.fillRect(x + 4, y + 6, 2, Math.round(exitRect.h) - 12, 12)
    }

    function drawPlateAndGate(): void {
        if (plateRect.w > 0) {
            let plateColor = corePlaced ? 5 : 9
            backgroundImage.fillRect(
                Math.round(plateRect.x), Math.round(plateRect.y) - 1,
                Math.round(plateRect.w), 2, plateColor
            )
            backgroundImage.drawRect(
                Math.round(plateRect.x + plateRect.w / 2 - 3),
                Math.round(plateRect.y - 9), 6, 7, 5
            )
        }

        if (gateStyle == "door") {
            let color = corePlaced ? 9 : 5
            backgroundImage.fillRect(
                Math.round(gateRect.x), Math.round(gateRect.y),
                Math.max(2, Math.round(gateRect.w)), Math.round(gateRect.h),
                corePlaced ? 12 : color
            )
            if (corePlaced) {
                backgroundImage.drawRect(
                    Math.round(gateRect.x), Math.round(gateRect.y),
                    Math.max(2, Math.round(gateRect.w)), Math.round(gateRect.h), 5
                )
            }
        } else if (gateStyle == "bridge") {
            if (corePlaced) {
                drawPlatform(gateRect, 5, false)
            } else {
                backgroundImage.drawRect(
                    Math.round(gateRect.x), Math.round(gateRect.y),
                    Math.round(gateRect.w), 3, 9
                )
            }
        }
    }

    function drawBreathingGuide(): void {
        let phase = breathClock % 9
        let inhale = phase < 4
        let radius = inhale ? 5 + phase * 1.5 : 11 - (phase - 4) * 1.2
        let cx = 80
        let cy = 53
        let size = Math.round(radius * 2)

        backgroundImage.drawRect(
            Math.round(cx - radius), Math.round(cy - radius), size, size, 1
        )
        backgroundImage.fillRect(cx - 2, cy - 2, 5, 5, breathingHeld() ? 5 : 9)
        printCentered(inhale ? "BREATHE IN" : "BREATHE OUT", 72, 1)
        backgroundImage.drawRect(48, 87, 64, 4, 1)
        backgroundImage.fillRect(49, 88, Math.round(62 * fogProgress), 2, 5)
    }

    function drawGame(): void {
        backgroundImage.fill(12)
        backgroundImage.fillRect(0, 78, SCREEN_W, 42, 8)
        backgroundImage.fillRect(0, 94, SCREEN_W, 26, 12)
        addStars()

        for (let i = 0; i < basePlatforms.length; i++) {
            drawPlatform(basePlatforms[i], 8, basePlatforms[i].h > 8)
        }

        if (roomIndex == 0 && fogProgress >= 1) {
            for (let i = 0; i < floatingPlatforms.length; i++) {
                drawPlatform(floatingPlatforms[i], 9, false)
            }
        }

        drawPlateAndGate()
        drawPortal()

        // The fog is a solid-color veil in Arcade. The original soft gradient
        // and animated particles are replaced with a lighter pixel overlay.
        if (roomIndex == 0 && fogProgress < 1) {
            backgroundImage.fillRect(50, 0, 60, 120, 9)
            for (let i = 0; i < 8; i++) {
                let x = 53 + ((i * 17 + Math.round(breathClock * 8)) % 54)
                let y = 23 + ((i * 13) % 74)
                backgroundImage.setPixel(x, y, 1)
            }
            drawBreathingGuide()
        }

        // Keep the fog out of the HUD rows; the hint text shares the fog color.
        if (roomIndex == 0 && fogProgress < 1) backgroundImage.fillRect(50, 0, 60, 37, 12)

        // Draw the HUD after the fog veil so its text stays readable.
        backgroundImage.print(
            (roomIndex + 1) + "/3 " + roomName(roomIndex), 2, 2, 1
        )
        backgroundImage.print(roomHintOne(roomIndex), 2, 10, 9)
        backgroundImage.print(roomHintTwo(roomIndex), 2, 18, 1)

        if (mode == 1) {
            backgroundImage.print("ACTIVE: " + (activePlayer == 0 ? "LUMI" : "NOX"), 2, 28, 5)
            printRight("MENU: SWITCH", 2, 1)
        } else {
            backgroundImage.print("P1 LUMI  P2 NOX", 2, 28, 5)
            printRight("MENU: RESET", 2, 1)
        }
        printRight("SCORE: " + score, 28, 5)

        if (exitTimer > 0) {
            backgroundImage.fillRect(72, 116, Math.round(16 * Math.min(1, exitTimer / 0.9)), 2, 5)
        }
    }

    function drawEnd(): void {
        backgroundImage.fill(12)
        addStars()
        printCentered("YOU MADE IT THROUGH", 12, 1)
        printCentered("SCORE: " + score, 23, 5)
        printCentered("EVERY ROOM IS EASIER", 38, 9)
        printCentered("WHEN IT IS SHARED.", 48, 9)
        printCentered("HOW DO YOU FEEL NOW?", 66, 1)
        printCentered("MOOD: " + moodName(moodIndex), 78, 5)
        printCentered("LEFT / RIGHT: CHOOSE", 92, 1)
        printCentered("A: CONFIRM  B: MENU", 106, 9)
    }

    function drawThanks(): void {
        backgroundImage.fill(12)
        addStars()
        printCentered("THANKS FOR CHECKING IN", 32, 1)
        if (preMood < 0 || moodIndex < 0) {
            printCentered("TAKE THINGS AT YOUR PACE.", 56, 9)
        } else if (endMoodIndex == 0) {
            printCentered("GLAD THINGS FEEL LIGHTER.", 56, 9)
        } else if (endMoodIndex == 1) {
            printCentered("THE SAME IS OKAY, TOO.", 56, 9)
        } else {
            printCentered("THANKS FOR BEING HONEST.", 56, 9)
        }
        printCentered("A: BACK TO MENU", 91, 5)
    }

    function printCentered(text: string, y: number, color: number): void {
        backgroundImage.print(text, Math.max(0, Math.idiv(SCREEN_W - text.length * 6, 2)), y, color)
    }

    function printRight(text: string, y: number, color: number): void {
        backgroundImage.print(text, SCREEN_W - 2 - text.length * 6, y, color)
    }

    function drawTutorial(): void {
        backgroundImage.fill(12)
        printCentered("HOW TO PLAY", 4, 1)
        backgroundImage.fillRect(22, 14, 116, 1, 9)
        printCentered("GET BOTH LIGHTS TO THE", 18, 1)
        printCentered("EXIT TO CLEAR A ROOM.", 27, 1)
        printCentered("D-PAD: MOVE   UP: JUMP", 39, 9)
        printCentered("A: GRAB / PASS / PLACE", 48, 9)
        if (selectedMode == 1) {
            printCentered("MENU: SWITCH LIGHT", 57, 9)
            printCentered("B + MENU: RESET ROOM", 66, 9)
        } else {
            printCentered("P2 USES THEIR OWN PAD", 57, 9)
            printCentered("MENU: RESET ROOM", 66, 9)
        }
        printCentered("ROOM 1: HOLD B TO", 78, 1)
        printCentered("BREATHE IN, LET GO OUT", 87, 1)
        printCentered("CLEAR FAST FOR MORE POINTS", 98, 5)
        printCentered("A: BEGIN   B: BACK", 110, 5)
    }

    function drawAgreement(): void {
        backgroundImage.fill(12)
        addStars()
        printCentered("USER AGREEMENT", 4, 1)
        backgroundImage.fillRect(22, 14, 116, 1, 9)
        printCentered("THIS GAME COLLECTS", 24, 1)
        printCentered("GAMEPLAY DATA FOR", 34, 1)
        printCentered("ANALYTICS TO HELP US", 44, 1)
        printCentered("IMPROVE IT.", 54, 1)
        printCentered("YOU CAN STILL PLAY", 70, 9)
        printCentered("IF YOU SAY NO.", 80, 9)
        printCentered("A: I AGREE  B: NO THANKS", 104, 5)
    }

    function drawConsent(): void {
        backgroundImage.fill(12)
        addStars()
        printCentered("BEFORE YOU PLAY", 8, 1)
        backgroundImage.fillRect(22, 18, 116, 1, 9)
        printCentered("THIS GAME COLLECTS", 26, 1)
        printCentered("GAMEPLAY DATA FOR", 36, 1)
        printCentered("ANALYTICS TO HELP US", 46, 1)
        printCentered("IMPROVE IT.", 56, 1)
        printCentered("YOU CAN STILL PLAY", 72, 9)
        printCentered("IF YOU SAY NO.", 82, 9)
        printCentered("A: AGREE   B: NO THANKS", 104, 5)
    }

    export function render(): void {
        if (!backgroundImage) return

        if (gameState == "consent") {
            drawConsent()
        } else if (gameState == "agreement") {
            drawAgreement()
        } else if (gameState == "tutorial") {
            drawTutorial()
        } else if (gameState == "menu") {
            drawMenu()
        } else if (gameState == "play") {
            drawGame()
        } else if (gameState == "end") {
            drawEnd()
        } else {
            drawThanks()
        }
    }
}
