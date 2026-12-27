import BlockGenerator from "../../block/blockGenerator";
import SFX from "../../sfx";
import Sphinx from "./sphinx";

// Level 12: plays like Sphinx, but comes back from the dead once per match and punishments do not slow it down
export default class Anubis extends Sphinx {

    constructor(document: Document, preffix: string, sfx: SFX, blockGenerator: BlockGenerator, side: number){
        super(document, preffix, sfx, blockGenerator, side)
        this.alternatesWhenScared = false
        this.extraLives = 1
        this.errorRate = 0.01
        this.slowsWhenPunished = false
    }

    protected getName(): string {
        return "Anubis"
    }
}
