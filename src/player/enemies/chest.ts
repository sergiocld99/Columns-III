import BlockGenerator from "../../block/blockGenerator";
import { MagicStoneJewels } from "../../jewel";
import SFX from "../../sfx";
import CpuPlayer from "../cpuPlayer";

// Level 4: throws its first 6 blocks without thinking, one in each column, and attacks with 20 points, or before if in danger
export default class Chest extends CpuPlayer {

    constructor(document: Document, preffix: string, sfx: SFX, blockGenerator: BlockGenerator, side: number){
        super(document, preffix, sfx, blockGenerator, side)
        this.maxSpeed = 0.19
        this.errorRate = 0.18
        this.openingCols = [0, 2, 4, 1, 3, 5]
    }

    protected shouldPush(): boolean {
        if (this.blueScore < 10) return false
        if (this.isScared()) return true
        return this.blueScore >= 20
    }

    protected manageMagicStone(): MagicStoneJewels {
        if (this.board.hasJewelsInRow(7,0)) return MagicStoneJewels.PUSH_DOWN
        return MagicStoneJewels.CLEAR
    }

    protected getMinRowForSpeeding(): number {
        return 0
    }

    protected getName(): string {
        return "Chest"
    }
}
