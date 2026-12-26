import BlockGenerator from "../../block/blockGenerator";
import { MagicStoneJewels } from "../../jewel";
import SFX from "../../sfx";
import CpuPlayer from "../cpuPlayer";

// Level 2: attacks little and often
export default class Bat extends CpuPlayer {

    constructor(document: Document, preffix: string, sfx: SFX, blockGenerator: BlockGenerator, side: number){
        super(document, preffix, sfx, blockGenerator, side)
        this.maxSpeed = 0.13
        this.errorRate = 0.26
    }

    protected shouldPush(): boolean {
        return this.blueScore >= 10
    }

    protected manageMagicStone(): MagicStoneJewels {
        return MagicStoneJewels.PUSH_UP
    }

    protected getMinRowForSpeeding(): number {
        return 0
    }

    protected getName(): string {
        return "Bat"
    }
}
