import { Jewel } from "../jewel";

const BURST_MS = 750
const FADE_FROM = 0.55
const GRAVITY = 1500    // px/s^2

export type BurstCell = { jewel: Jewel, row: number, col: number }

type Shard = {
    jewel: Jewel
    qx: number          // quarter of the jewel image: 0 or 1
    qy: number
    x: number           // initial center in px
    y: number
    vx: number          // px/s
    vy: number
    spin: number        // rad/s
}

// Visual effect: the given jewels split in quarters that fall to both sides
export default class BlockBurst {
    private shards: Shard[] = []
    private startTime = performance.now()

    constructor(cells: BurstCell[]){
        cells.forEach(({ jewel, row, col }) => {
            for (let q=0; q<4; q++){
                const qx = q % 2, qy = Math.floor(q / 2)
                const side = qx === 0 ? -1 : 1

                this.shards.push({
                    jewel, qx, qy,
                    x: col*50 + 15 + qx*20,
                    y: row*50 + 14.5 + qy*21,
                    vx: side * (90 + Math.random() * 160),
                    vy: -(120 + (1-qy) * 100 + Math.random() * 120),
                    spin: side * (3 + Math.random() * 7)
                })
            }
        })
    }

    isFinished(): boolean {
        return performance.now() - this.startTime >= BURST_MS
    }

    draw(imgs: HTMLImageElement[], ctx: CanvasRenderingContext2D, bw: boolean){
        const elapsed = performance.now() - this.startTime
        const progress = elapsed / BURST_MS
        if (progress >= 1) return

        const t = elapsed / 1000
        const alpha = progress < FADE_FROM ? 1 : (1 - progress) / (1 - FADE_FROM)

        this.shards.forEach(s => {
            const img = s.jewel.getImage(imgs, bw)
            const sw = img.naturalWidth / 2, sh = img.naturalHeight / 2
            if (sw === 0) return

            ctx.save()
            ctx.globalAlpha = alpha
            ctx.translate(s.x + s.vx*t, s.y + s.vy*t + GRAVITY*t*t/2)
            ctx.rotate(s.spin * t)
            ctx.drawImage(img, s.qx*sw, s.qy*sh, sw, sh, -10, -10.5, 20, 21)
            ctx.restore()
        })
    }
}
