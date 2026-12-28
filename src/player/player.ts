import Board from "../board";
import FallingBlock from "../block/fallingBlock";
import BlockBurst from "../block/blockBurst";
import { MagicStoneJewels } from "../jewel";
import PlayerStatus from "./playerStatus";
import NextBlock from "../block/nextBlock";
import SFX from "../sfx";
import BlockGenerator from "../block/blockGenerator";
import MagicStone from "../block/magicStone";

const PUNISHMENT_MS = 12000
const MAX_BLUE_SCORE = 120
const MAX_STARS = 10      // two lines, a longer streak is shown as a number
const FLIP_STEP = 0.1   // per frame, from 1 (normal) to -1 (upside down)

export default abstract class Player {
    nextBlock: NextBlock
    fallingBlock: FallingBlock
    board: Board
    autoPush: boolean
    maxSpeed = 0.5

    // punishments: black and white jewels, and board upside down
    poisoned = false
    flipped = false
    private poisonTimeout: number | undefined
    private flipTimeout: number | undefined
    private flipScale = 1

    private blockBroken = false
    private burst: BlockBurst | null = null

    // when scared: alternate between images 1 and 2, or show only image 2
    alternatesWhenScared = false

    // times it can come back after losing, per match
    extraLives = 0
    private usedLives = 0
    hasLost = false

    // only for CPUs: a bit slower after each minute of the match
    tiresOverTime = false

    // matches won in a row, it is kept between matches
    private winStreak = 0

    // references
    opponent: Player | null = null
    sfx: SFX
    blockGenerator: BlockGenerator

    // HTML elements
    statsEl: HTMLDivElement
    boardEl: HTMLCanvasElement
    nextEl: HTMLCanvasElement
    blueEl: HTMLParagraphElement
    whiteEl: HTMLParagraphElement
    streakEl: HTMLParagraphElement

    // context
    boardCtx: CanvasRenderingContext2D
    nextCtx: CanvasRenderingContext2D

    // match status
    blueScore = 0
    clearCount = 0
    status = PlayerStatus.WAITING
    timesInState = 0
    ticks = 0
    multiplier = 3
    lastArrowCount = 0
    currentBlockIndex = 0
    speed = 0.20

    constructor(document: Document, preffix: string, sfx: SFX, blockGenerator: BlockGenerator, autoPush: boolean) {
        this.nextBlock = blockGenerator.getCopy(this.currentBlockIndex)
        this.fallingBlock = new FallingBlock(this.nextBlock)
        //this.nextBlock = blockGenerator.getCopy(++this.currentBlockIndex)
        this.board = new Board(13, 6)
        this.sfx = sfx
        this.blockGenerator = blockGenerator
        this.autoPush = autoPush

        // HTML references
        this.statsEl = document.getElementById(`${preffix}_stats`) as HTMLDivElement
        this.blueEl = this.statsEl.getElementsByClassName("blue-score")[0] as HTMLParagraphElement
        this.whiteEl = this.statsEl.getElementsByClassName("white-score")[0] as HTMLParagraphElement
        this.streakEl = this.statsEl.getElementsByClassName("win-streak")[0] as HTMLParagraphElement
        this.nextEl = this.statsEl.getElementsByClassName("next-board")[0] as HTMLCanvasElement
        this.nextCtx = this.nextEl.getContext("2d")!

        this.boardEl = document.getElementById(`${preffix}_board`) as HTMLCanvasElement
        this.boardCtx = this.boardEl.getContext("2d")!

        // clear the stars of the previous player on this side
        this.setWinStreak(0)
    }

    loop() {
        switch (this.status) {
            case PlayerStatus.FALLING_BLOCK:
                // wait until the jewels of an attack have landed
                if (this.board.hasDroppingJewels()) break
                if (this.blockBroken) this.nextFallingBlock()
                this.stepFalling()
                break
            case PlayerStatus.CLEARING:
                this.stepClearing()
                break
            case PlayerStatus.APPLYING_GRAVITY:
                this.stepGravity()
                break
            case PlayerStatus.PAUSE:
                break
        }
    }

    protected stepFalling() {
        if (this.board.jewelsOutside.length){
            this.lose()
            return
        }

        this.fallingBlock.row += this.speed

        if (this.fallingBlock.row > this.board.getLastEmptyRow(this.fallingBlock.col) - 2) {
            this.fallingBlock.row -= this.speed

            let success = this.board.placeBlock(this.fallingBlock)

            if (success) {
                this.status = PlayerStatus.CLEARING
                this.timesInState = 0
                this.multiplier = 3

                // check if it's magic stone
                if (this.fallingBlock.isMagicStone()){
                    switch (this.fallingBlock.getBottomJewel().color){
                        case MagicStoneJewels.PUSH_UP:
                            // push opponent
                            this.pushOpponentUsingArrow()
                            break
                        case MagicStoneJewels.CLEAR:
                            // clear
                            let topCell = this.board.getTopCell(this.fallingBlock.col)
                            if (topCell) this.board.clearColor(topCell.color)
                            this.multiplier = 0
                            break
                        case MagicStoneJewels.PUSH_DOWN:
                            // push down: the two bottom rows disappear
                            this.board.removeBottomRows(2)
                            this.sfx.playNormalPush()
                            break
                    }
                }

            } else {
                this.lose()
            }

            //this.nextFallingBlock()
        }
    }

    private stepClearing() {
        if (this.timesInState === 0) {
            let recheck = this.board.checkEverything()

            if (recheck) {
                this.sfx.playClear(Math.ceil(this.multiplier / 4))
            } else {

                this.status = PlayerStatus.FALLING_BLOCK
                this.nextFallingBlock()

                // push
                if (this.shouldPush()){
                    setTimeout(() => this.pushOpponent(), 250)
                }

                // arrow generation
                if (this.clearCount >= this.lastArrowCount + 20){
                    this.sfx.playMagicStone()
                    this.lastArrowCount = this.clearCount
                    this.nextBlock = new MagicStone()
                }

                // punish opponent if clearing chain was at least 3
                if (this.multiplier > 11){
                    setTimeout(() => {
                        this.sfx.playPoisoned()
                        this.opponent?.punish()
                    }, 500)
                }
            }
        } else if (this.timesInState >= 15) {
            this.status = PlayerStatus.APPLYING_GRAVITY
        }

        this.timesInState++
    }

    private stepGravity() {
        if (this.multiplier > 0){
            let clears = this.board.currentClearCount
            this.updateBlueScore(clears * this.multiplier * (Math.floor(this.blueScore / 30) + 1))
            this.clearCount += clears
            this.whiteEl.innerHTML = this.clearCount.toString()
            this.multiplier += 4
        }   
        
        if (this.board.clearPending()){
            // there are no jewels outside
            this.status = PlayerStatus.CLEARING
            this.timesInState = 0

        } else {
            this.lose()
        }
    }

    private lose() {
        if (this.usedLives < this.extraLives){
            this.usedLives++
            this.revive()
        } else {
            this.hasLost = true
            this.setWinStreak(0)
            this.opponent?.setWinStreak(this.opponent.winStreak + 1)
            this.sfx.playLose()
            this.pause()
        }
    }

    private setWinStreak(count: number) {
        this.winStreak = count
        this.streakEl.textContent = count > MAX_STARS ? `★ x${count}` : "★".repeat(count)
    }

    // empty the board and turn the opponent's upside down
    private revive() {
        this.burst = new BlockBurst(this.board.getJewels())
        this.board.reset()
        this.clearPunishments()
        this.status = PlayerStatus.FALLING_BLOCK
        this.nextFallingBlock()

        this.sfx.playBigPush()
        this.sfx.playPoisoned()
        this.opponent?.flip()
    }

    // ---- EFFECTS -----------------------------

    public breakFallingBlock(): void {
        if (this.status === PlayerStatus.FALLING_BLOCK && !this.blockBroken){
            if (this.fallingBlock.isMagicStone()){
                console.log("Magic Stone broken")
            }

            // the next block appears when the jewels finish falling
            this.blockBroken = true
            this.burst = new BlockBurst(this.fallingBlock.jewels.map((jewel, i) => (
                { jewel, row: this.fallingBlock.row + i, col: this.fallingBlock.col }
            )))
            this.sfx.playBreak()
        }
    }

    protected abstract shouldPush(): boolean

    // called after each minute of the match
    onMinutePassed(): void {}

    // called when the opponent sends jewels to this board
    protected onAttacked(): void {}

    private pushOpponentUsingArrow(){
        if (!this.opponent) return
        this.sfx.playNormalPush()

        // add one mysterious jewel in each column
        for (let c=0; c<this.board.colCount; c++){
            this.opponent.board.poisonColumn(c, c)
        }

        // always at the end!
        this.opponent.breakFallingBlock()
        this.opponent.onAttacked()
    }

    protected pushOpponent() {
        if (!this.opponent || this.blueScore < 10 || this.status != PlayerStatus.FALLING_BLOCK) return

        let count = Math.floor(this.blueScore / 10)
        if (count >= 3) this.sfx.playBigPush()
        else this.sfx.playNormalPush()

        // random
        let attemptsLeft = 100
        let added = 0
        let order = 0

        while (this.blueScore >= 10 && --attemptsLeft > 0) {
            let randomIndex = Math.floor(Math.random() * this.board.colCount)
            const placed = this.opponent.board.poisonColumn(randomIndex, order)
            added += placed
            order += placed
            if (added >= 2) {
                this.updateBlueScore(-10)
                added = 0
            }
        }

        // always at the end!
        this.opponent.breakFallingBlock()
        this.opponent.onAttacked()
    }

    // random punishment, choosing the other one if there is already one active
    protected punish(){
        const flip = this.poisoned === this.flipped ? Math.random() < 0.5 : this.poisoned
        if (flip) this.flip()
        else this.poison()
    }

    protected poison(){
        this.poisoned = true
        clearTimeout(this.poisonTimeout)
        this.poisonTimeout = window.setTimeout(() => this.poisoned = false, PUNISHMENT_MS)
    }

    // visual only: the board logic and the controls do not change
    protected flip(){
        this.flipped = true
        clearTimeout(this.flipTimeout)
        this.flipTimeout = window.setTimeout(() => this.flipped = false, PUNISHMENT_MS)
    }

    isPunished(): boolean {
        return this.poisoned || this.flipped
    }

    private clearPunishments(){
        clearTimeout(this.poisonTimeout)
        clearTimeout(this.flipTimeout)
        this.poisoned = false
        this.flipped = false
        this.flipScale = 1
    }

    // -------------------------------------

    // true while there is no block to control because of an attack
    isWaitingBlock(): boolean {
        return this.blockBroken || this.board.hasDroppingJewels()
    }

    nextFallingBlock(){
        this.blockBroken = false
        this.fallingBlock = new FallingBlock(this.nextBlock)
        this.nextBlock = this.blockGenerator.getCopy(++this.currentBlockIndex)
    }

    isScared(): boolean {
        return this.isPunished() || this.board.hasJewelsInRow(2,1)
    }

    drawNextBlock(imgJewels: HTMLImageElement[]) {
        this.nextCtx.clearRect(0, 0, this.nextEl.width, this.nextEl.height)
        this.nextCtx.save()
        this.applyFlip(this.nextCtx, this.nextEl.height)
        this.nextBlock.draw(imgJewels, this.nextCtx, this.poisoned)
        this.nextCtx.restore()
    }

    drawBoard(imgJewels: HTMLImageElement[]) {
        // turn gradually when the punishment starts or ends
        if (this.flipped) this.flipScale = Math.max(this.flipScale - FLIP_STEP, -1)
        else this.flipScale = Math.min(this.flipScale + FLIP_STEP, 1)

        this.boardCtx.save()
        this.applyFlip(this.boardCtx, this.boardEl.height)
        this.drawBoardContent(imgJewels)
        this.boardCtx.restore()
    }

    private applyFlip(ctx: CanvasRenderingContext2D, height: number) {
        ctx.translate(0, height / 2)
        ctx.scale(1, this.flipScale)
        ctx.translate(0, -height / 2)
    }

    protected drawBoardContent(imgJewels: HTMLImageElement[]) {
        this.ticks++
        this.board.draw(imgJewels, this.boardCtx, this.ticks, this.poisoned)

        if (this.status === PlayerStatus.FALLING_BLOCK && !this.isWaitingBlock())
            this.fallingBlock.draw(imgJewels, this.boardCtx, this.poisoned)

        if (this.burst){
            if (this.burst.isFinished()) this.burst = null
            else this.burst.draw(imgJewels, this.boardCtx, this.poisoned)
        }
    }

    clearBoardCtx(){
        this.boardCtx.clearRect(0, 0, this.boardEl.width, this.boardEl.height)
    }

    updateBlueScore(diff: number) {
        this.blueScore = Math.min(this.blueScore + diff, MAX_BLUE_SCORE)
        this.blueEl.innerHTML = this.blueScore.toString()

        if (this.blueScore >= 30) this.blueEl.style.color = "red"
        else this.blueEl.style.color = "aqua"
    }

    clearBlueScore() {
        this.blueScore = 0
        this.blueEl.innerHTML = this.blueScore.toString()
    }

    reset() {
        this.board.reset()
        this.blueScore = 0
        this.clearCount = 0
        this.lastArrowCount = 0
        this.blueEl.innerHTML = this.blueScore.toString()
        this.whiteEl.innerHTML = this.clearCount.toString()
        this.status = PlayerStatus.WAITING
        this.currentBlockIndex = 0
        this.nextBlock = this.blockGenerator.getCopy(this.currentBlockIndex)
        this.nextFallingBlock()
        this.timesInState = 0
        this.ticks = 0
        this.multiplier = 3
        this.clearPunishments()
        this.burst = null
        this.usedLives = 0
        this.hasLost = false
    }

    pause(){
        this.status = PlayerStatus.PAUSE
        if (this.opponent && this.opponent.status != PlayerStatus.PAUSE){
            this.opponent.pause()
        }
    }
}