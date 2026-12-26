import BlockGenerator from "../../block/blockGenerator";
import { Jewel, MagicStoneJewels } from "../../jewel";
import SFX from "../../sfx";
import CpuPlayer from "../cpuPlayer";

// Level 6: waits, but strikes to break a magic stone
export default class Snake extends CpuPlayer {

    constructor(document: Document, preffix: string, sfx: SFX, blockGenerator: BlockGenerator, side: number){
        super(document, preffix, sfx, blockGenerator, side)
        this.maxSpeed = 0.24
        this.errorRate = 0.10
    }

    protected shouldPush(): boolean {
        if (this.blueScore < 10 || !this.opponent) return false
        if (this.isScared()) return true
        if (!this.opponent.isWaitingBlock() && this.opponent.fallingBlock.isMagicStone()) return true
        return this.blueScore >= 20
    }

    protected manageMagicStone(topCell: Jewel | null): MagicStoneJewels {
        if (this.board.hasJewelsInRow(7,0)) return MagicStoneJewels.PUSH_DOWN
        if (topCell && this.board.stats.isPopularColor(topCell.color)) return MagicStoneJewels.CLEAR
        return MagicStoneJewels.PUSH_UP
    }

    protected getMinRowForSpeeding(): number {
        return -1
    }

    protected getName(): string {
        return "Snake"
    }
}
