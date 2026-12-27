import BlockGenerator from "../../block/blockGenerator";
import { MagicStoneJewels } from "../../jewel";
import SFX from "../../sfx";
import CpuPlayer from "../cpuPlayer";

// Level 6: never attacks first, but answers every attack with all the points it has accumulated
export default class Snake extends CpuPlayer {
    private provoked = false

    constructor(document: Document, preffix: string, sfx: SFX, blockGenerator: BlockGenerator, side: number){
        super(document, preffix, sfx, blockGenerator, side)
        this.maxSpeed = 0.24
        this.errorRate = 0.25
        this.pushesWhenStuck = false
        this.attacksWhenScared = false
    }

    reset(): void {
        super.reset()
        this.provoked = false
    }

    protected onAttacked(): void {
        this.provoked = true
    }

    protected shouldPush(): boolean {
        // the provocation is forgotten if there are not enough points to answer
        const answer = this.provoked && this.blueScore >= 10
        this.provoked = false
        return answer
    }

    protected manageMagicStone(): MagicStoneJewels {
        if (this.board.hasJewelsInRow(7,0)) return MagicStoneJewels.PUSH_DOWN
        return MagicStoneJewels.CLEAR
    }

    protected getMinRowForSpeeding(): number {
        return -1
    }

    protected getName(): string {
        return "Snake"
    }
}
