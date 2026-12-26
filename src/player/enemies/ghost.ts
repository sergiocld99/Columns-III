import BlockGenerator from "../../block/blockGenerator";
import { MagicStoneJewels } from "../../jewel";
import SFX from "../../sfx";
import CpuPlayer from "../cpuPlayer";

// Level 5: haunts the opponent when they are in danger, and never uses the last column
export default class Ghost extends CpuPlayer {

    constructor(document: Document, preffix: string, sfx: SFX, blockGenerator: BlockGenerator, side: number){
        super(document, preffix, sfx, blockGenerator, side)
        this.maxSpeed = 0.21
        this.errorRate = 0.14
        this.avoidedCols = [5]
    }

    protected shouldPush(): boolean {
        if (this.blueScore < 10) return false
        if (this.opponent?.isScared()) return true
        return this.blueScore >= 20
    }

    protected manageMagicStone(): MagicStoneJewels {
        if (this.board.hasJewelsInRow(7,0)) return MagicStoneJewels.PUSH_DOWN
        return MagicStoneJewels.PUSH_UP
    }

    protected getMinRowForSpeeding(): number {
        return -1
    }

    protected getName(): string {
        return "Ghost"
    }
}
