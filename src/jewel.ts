// Jewel, 6 color variants
export const COLOR_VARIANTS_COUNT = 6
export const enum MagicStoneJewels { PUSH_UP = 7, CLEAR, PUSH_DOWN }

// Entry animation of the jewels sent by an attack
const DROP_MS = 450
const DROP_STAGGER_MS = 45
const DROP_MAX_DELAY_MS = 400

export class Jewel {
    color: number
    clearing = false
    mysterious = false
    private dropStart: number | null = null

    constructor(color: number){
        this.color = color
    }

    setClearing(){
        this.clearing = true
    }

    // visual only: the jewel already occupies its cell while it is seen falling
    startDrop(order: number){
        this.dropStart = performance.now() + Math.min(order * DROP_STAGGER_MS, DROP_MAX_DELAY_MS)
    }

    isDropping(): boolean {
        return this.dropStart !== null && performance.now() < this.dropStart + DROP_MS
    }

    // from 0 (above the board) to 1 (in its cell)
    private getDropProgress(): number {
        if (this.dropStart === null) return 1
        const t = (performance.now() - this.dropStart) / DROP_MS

        if (t >= 1){
            this.dropStart = null
            return 1
        }

        return t <= 0 ? 0 : t * t
    }

    equals(other: Jewel) : boolean {
        return other && other.color === this.color
    }

    isMagicStoneType(){
        return this.color >= 7 && this.color <= 9
    }

    isPushUpType(){
        return this.color === MagicStoneJewels.PUSH_UP
    }

    isClearType(){
        return this.color === MagicStoneJewels.CLEAR
    }

    isPushDownType(){
        return this.color === MagicStoneJewels.PUSH_DOWN
    }

    draw(imgs: HTMLImageElement[], ctx: CanvasRenderingContext2D, row: number, col: number, bw: boolean){
        let mx = 5, my = 4
        let dx = col*50+mx, dy = row*50+my
        let dw = 50-mx*2, dh = 50-my*2
        dy = -50 + (dy + 50) * this.getDropProgress()
        let resource: HTMLImageElement
        
        if (this.mysterious){
            if (this.clearing){
                resource = imgs[(bw ? 10:0) + this.color]
            } else {
                resource = imgs[6]
            }
        } else {
            if (this.isMagicStoneType()){
                resource = imgs[this.color]
            } else {
                resource = imgs[(bw ? 10:0) + this.color]
            }
        }

        ctx.drawImage(resource,dx,dy,dw,dh)
    }
}