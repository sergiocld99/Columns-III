import BlockGenerator from "../block/blockGenerator";
import { ClearPredict } from "../clearPredict";
import { COLOR_VARIANTS_COUNT, Jewel, MagicStoneJewels } from "../jewel";
import SFX from "../sfx";
import { randInt } from "../utils";
import Player from "./player";
import PlayerStatus from "./playerStatus";

const OPENING_SPEED = 0.50
const SLOW_SPEED = 0.10
const TIRED_STEP = 0.05         // part of its speed lost per minute
const MIN_SPEED_FACTOR = 0.5    // it never gets slower than this

export default abstract class CpuPlayer extends Player {
    auxTicks = 0
    doNotMove = false
    targetCol = -1
    timesRotated = 0
    private isMistake = false
    private plannedColors: string | null = null     // order of the jewels, if there is no direct clear
    side: number
    errorRate = 0   // probability of choosing a random column
    pushesWhenStuck = true  // attack early if there is no good column for the block
    slowsWhenPunished = true    // half of its maximum speed during a punishment
    openingCols: number[] = []  // columns for the first blocks of the match, thrown at full speed as they come
    private openingIndex = 0
    private speedFactor = 1     // decreases every minute if it gets tired
    attacksWhenScared = true    // use the points immediately when in danger
    private scaredAttackDone = false
    avoidedCols: number[] = []  // columns where it never places a block (except 2, where blocks appear)

    constructor(document: Document, preffix: string, sfx: SFX, blockGenerator: BlockGenerator, side: number){
        super(document, preffix, sfx, blockGenerator, true)
        this.side = side
    }

    reset(): void {
        this.openingIndex = 0
        this.speedFactor = 1
        super.reset()
        this.doNotMove = false
        this.targetCol = -1
        this.slowDown()
        this.timesRotated = 0
    }

    onMinutePassed(): void {
        if (this.tiresOverTime) this.speedFactor = Math.max(this.speedFactor - TIRED_STEP, MIN_SPEED_FACTOR)
    }

    loop(): void {
        // once per block at most, so a full opponent board is not attacked on every step
        if (this.attacksWhenScared && !this.scaredAttackDone && this.status === PlayerStatus.FALLING_BLOCK
            && this.blueScore >= 10 && this.isScared()){
            this.scaredAttackDone = true
            this.pushOpponent()
        }

        super.loop()
    }

    nextFallingBlock(): void {
        super.nextFallingBlock()
        this.scaredAttackDone = false
        this.plannedColors = null
        this.isMistake = false
        this.slowDown()
        this.doNotMove = false
        this.timesRotated = 0
        this.targetCol = -1
        const avoidedCols = [...this.avoidedCols, ...this.getUnreachableCols(), ...this.getDeadlyCols()]

        if (this.isOpening()){
            this.targetCol = this.openingCols[this.openingIndex]
            this.speed = OPENING_SPEED * this.speedFactor
            return
        }

        // mistake: any column with more than 3 free cells
        if (Math.random() < this.errorRate){
            const free = [0,1,2,3,4,5].filter(c => this.board.matrix[3][c] === null && !avoidedCols.includes(c))

            if (free.length){
                this.targetCol = free[randInt(free.length)]
                this.isMistake = true
                return
            }
        }
        
        // quick search
        if (this.fallingBlock.colorCount < 3){
            if (this.board.isColumnEmpty(2)){
                this.targetCol = 2
                return
            }  

            let targetColor = this.fallingBlock.getRepeatedColor()
            let topCell
            
            for (let c=0; c<this.board.colCount; c++){
                if (avoidedCols.includes(c)) continue
                topCell = this.board.getTopCell(c)
                if (topCell && topCell.color === targetColor && this.board.matrix[1][c] === null){
                    this.targetCol = c
                    return
                }
            }
        } else {
            // for each jewel
            for(let i=0; i<3; i++){
                let candidate = this.board.findTargetColumn(this.fallingBlock.jewels[i], avoidedCols)
                if (candidate) {
                    this.targetCol = candidate
                    return
                }
            }
        }

        // build column candidates
        let median = this.fallingBlock.getMedianColor()
        //let 
        let candidates = this.board.stats.getMaxColumnOccurrences(median).filter(c => !avoidedCols.includes(c))

        // clear prediction
        let combinations = this.fallingBlock.getAllCombinations()

        for (let i=0; i<candidates.length; i++){
            for (let j=0; j<combinations.length; j++){
                let predict = this.board.predictClear(combinations[j], candidates[i])
                // do not target col 5 if col 4 height is maximum
                if (predict && !(i === 5 && this.board.matrix[4][0])) {
                    this.targetCol = candidates[i]
                    if (this.side) console.log("Can clear in column", candidates[i])
                    return
                }
            }
        }

        // no direct clear: prepare the next ones
        const placement = this.board.findBestPlacement(this.fallingBlock.jewels, avoidedCols)

        if (placement){
            this.targetCol = placement.col
            this.plannedColors = this.getColorOrder(placement.jewels)
        } else {
            // still no luck...
            this.targetCol = this.board.getLowestColumn(avoidedCols)
            if (this.pushesWhenStuck) setTimeout(() => this.pushOpponent(), 500)
        }
    }

    private getColorOrder(jewels: Jewel[]): string {
        return jewels.map(jw => jw.color).join()
    }

    // columns that are completely full, and the ones behind them
    private getUnreachableCols(): number[] {
        const isFull = (c: number) => this.board.matrix[0][c] !== null

        return [0,1,3,4,5].filter(col => {
            const step = Math.sign(col - 2)
            for (let c=2+step; c !== col+step; c += step) if (isFull(c)) return true
            return false
        })
    }

    // columns without space for the block, where it would not clear anything either
    private getDeadlyCols(): number[] {
        if (this.fallingBlock.isMagicStone()) return []

        return [0,1,2,3,4,5].filter(c =>
            this.board.getFreeCells(c) < 3 && !this.board.findSavingOrder(this.fallingBlock.jewels, c))
    }

    // the block does not fit in its target column, so it needs the exact order
    private isTightTarget(): boolean {
        return this.targetCol >= 0 && !this.fallingBlock.isMagicStone() && this.board.getFreeCells(this.targetCol) < 3
    }

    // the block could land by accident on a tall column before reaching its target
    private isCrossingTallColumn(): boolean {
        const step = Math.sign(this.targetCol - this.fallingBlock.col)

        for (let c=this.fallingBlock.col; c !== this.targetCol; c += step){
            if (this.board.matrix[5][c]) return true
        }

        return false
    }

    private isOpening(): boolean {
        return this.openingIndex < this.openingCols.length && !this.fallingBlock.isMagicStone()
    }

    stepFalling(){
        const opening = this.isOpening()
        super.stepFalling()

        // only placed blocks count: if an attack breaks one, its column is repeated
        if (opening && this.status === PlayerStatus.CLEARING){
            this.openingIndex++
            return
        }

        this.auxTicks++

        // hurry sideways, without waiting for the block to enter the board
        const tight = !opening && this.isTightTarget()
        const hurry = tight || (this.targetCol >= 0 && this.isCrossingTallColumn())

        if (tight){
            const order = this.board.findSavingOrder(this.fallingBlock.jewels, this.targetCol)
            if (order && this.getColorOrder(order) !== this.getColorOrder(this.fallingBlock.jewels)) this.fallingBlock.rotate(this.sfx)
        }

        const canMove = hurry ? this.auxTicks >= 2 : this.auxTicks >= 5 && this.fallingBlock.row > -2.5

        if (canMove && !this.doNotMove){
            this.auxTicks = 0

            let currentCol = this.fallingBlock.col

            if (currentCol > this.targetCol) {
                this.fallingBlock.moveLeft(this.board)
                this.timesRotated = 0
            } else if (currentCol < this.targetCol) {
                // if (currentCol === 3 && this.board.matrix[2][4]){
                //     console.log("Column 4 avoided for", this.getName())
                // } else {
                    this.fallingBlock.moveRight(this.board)
                    this.timesRotated = 0
                    
                // }
            } else {
                this.doNotMove = true
            }
        }

        if (opening || hurry) return

        if (this.auxTicks % 5 === 0){
            let topCell = this.board.getTopCell(this.fallingBlock.col)

            if (this.fallingBlock.isMagicStone()){
                if (topCell && !topCell.mysterious) this.doNotMove = true
                this.speedUp()
                let target = this.manageMagicStone(topCell)
                if (this.fallingBlock.getBottomJewel().color != target) this.fallingBlock.rotate(this.sfx)
            } else if (this.board.canClear(this.fallingBlock)){
                if (this.fallingBlock.colorCount === 2 && topCell?.equals(this.fallingBlock.getRepeatedJewel())){
                    if (this.fallingBlock.areBottomJewelsTheSame()){
                        this.doNotMove = true
                        this.speedUp()
                    } else this.fallingBlock.rotate()
                } else {
                    this.doNotMove = true
                    this.speedUp()
                }
            } else {
                this.doNotMove = false
                if (this.board.isColumnEmpty(this.fallingBlock.col)) this.speedUp()
                else this.slowDown()
                
                if (this.plannedColors !== null){
                    if (this.getColorOrder(this.fallingBlock.jewels) !== this.plannedColors) this.fallingBlock.rotate(this.sfx)
                    else if (this.fallingBlock.col === this.targetCol) this.speedUp()
                } else if (++this.timesRotated < 4) {
                    this.fallingBlock.rotate(this.sfx)
                } else if (this.fallingBlock.colorCount === 2 && !this.fallingBlock.areTopJewelsTheSame()){
                    this.fallingBlock.rotate(this.sfx)
                } else {
                    this.speedUp()
                }
            }
        }
    }

    private speedUp(){
        if (this.fallingBlock.row > this.getMinRowForSpeeding()){
            this.speed = this.speedFactor * this.maxSpeed / (this.slowsWhenPunished && this.isPunished() ? 2 : 1)
        }
    }

    private slowDown(){
        this.speed = SLOW_SPEED * this.speedFactor
    }

    protected drawBoardContent(imgJewels: HTMLImageElement[]): void {
        // show target col, in red if it was chosen by mistake
        if (this.sfx.stage < 4 && this.targetCol >= 0){
            this.boardCtx.fillStyle = this.isMistake ? "#2A0B0B" : "#0B170F"
            this.boardCtx.fillRect(50*this.targetCol,0,50,13*50)
        }

        super.drawBoardContent(imgJewels)
    }

    protected abstract manageMagicStone(topCell: Jewel | null): MagicStoneJewels
    protected abstract getMinRowForSpeeding(): number
    protected abstract getName(): string
}