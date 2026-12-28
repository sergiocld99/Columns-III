import BlockGenerator from "../block/blockGenerator";
import { COLOR_VARIANTS_COUNT } from "../jewel";
import SFX from "../sfx";
import Player from "./player";

const NORMAL_SPEED = 0.07    // slower than the CPUs, to have time to move when there is little space
const FAST_SPEED = 0.5       // while pressing down

export default class ManualPlayer extends Player {
    pressingDown = false
    speed = NORMAL_SPEED

    constructor(document: Document, preffix: string, sfx: SFX, blockGenerator: BlockGenerator){
        super(document, preffix, sfx, blockGenerator, false)

        // KEY LISTENER
        document.addEventListener("keydown", e => {
            const canMove = !this.isWaitingBlock()

            if (e.key === "ArrowLeft") canMove && this.fallingBlock.moveLeft(this.board)
            else if (e.key === "ArrowRight") canMove && this.fallingBlock.moveRight(this.board)
            else if (e.key === "ArrowDown") this.pressingDown = true
            else if (e.key === " ") canMove && this.fallingBlock.rotate(sfx)
            else if (e.key === 'z' || e.key === 'Z') this.pushOpponent()
            else console.log(e.key)
        })

        document.addEventListener("keyup", e => {
            if (e.key === "ArrowDown") this.pressingDown = false
        })
    }

    protected stepFalling(): void {
        super.stepFalling()

        if (this.pressingDown){
            this.speed = FAST_SPEED
        } else {
            this.speed = NORMAL_SPEED
        }
    }

    protected shouldPush(): boolean {
        return this.blueScore >= 30
    }
}