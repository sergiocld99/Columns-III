import BlockGenerator from "../../block/blockGenerator";
import { MagicStoneJewels } from "../../jewel";
import SFX from "../../sfx";
import CpuPlayer from "../cpuPlayer";

// Level 7: never stops attacking nor defends itself
export default class Zombi extends CpuPlayer {

    constructor(document: Document, preffix: string, sfx: SFX, blockGenerator: BlockGenerator, side: number){
        super(document, preffix, sfx, blockGenerator, side)
        this.maxSpeed = 0.27
        this.errorRate = 0.06
    }

    protected shouldPush(): boolean {
        return this.blueScore >= 10
    }

    protected manageMagicStone(): MagicStoneJewels {
        return MagicStoneJewels.PUSH_UP
    }

    protected getMinRowForSpeeding(): number {
        return -1
    }

    protected getName(): string {
        return "Zombi"
    }
}
