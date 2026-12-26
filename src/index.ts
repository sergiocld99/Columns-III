import BlockGenerator from "./block/blockGenerator";
import PlayerStatus from "./player/playerStatus";
import SFX from "./sfx";
import { randInt } from "./utils";
import Match from "./match/match";
import { MatchStatus } from "./match/matchStatus";
import Player from "./player/player";
import ManualPlayer from "./player/manualPlayer";
import Mommy from "./player/enemies/mommy";
import Sphinx from "./player/enemies/sphinx";
import Witch from "./player/enemies/witch";
import Scorpion from "./player/enemies/scorpion";
import Spider from "./player/enemies/spider";

let imgJewels: HTMLImageElement[] = []

function loadImgJewels(stage: number) {
    imgJewels = Array(6)

    // normal jewels
    for (let j=0; j<6; j++){
        let img = new Image()
        img.src = `jewels/st${stage < 4 ? 1 : stage}-${j+1}.png`
        imgJewels[j] = img
    }

    imgJewels.push(document.getElementById('mysterious') as HTMLImageElement)
    
    // magic stone
    for (let i=0; i<3; i++){
        let img = new Image()
        img.src = `jewels/ms-${i+1}.png`
        imgJewels.push(img)
    }

    // black and white jewels
    for (let j=0; j<6; j++){
        let img = new Image()
        img.src = `jewels/st${stage < 4 ? 1 : stage}-${j+1}-bw.png`
        imgJewels.push(img)
    }
}

// Player 2 GFX
const characterCanvas = document.getElementsByClassName("enemy-box")[0] as HTMLCanvasElement
const characterCtx = characterCanvas.getContext("2d")!
const sphinxImgs = Array(3)

for (let i=0; i<sphinxImgs.length; i++) {
    let img = new Image()
    img.src = `gfx/sphinx-${i+1}.png`
    sphinxImgs[i] = img
}

// Rivals available for player 2 (keys match the options of the rival selector)
const RIVALS = { Sphinx, Mommy, Witch, Scorpion, Spider }
type RivalName = keyof typeof RIVALS
let rivalName: RivalName = "Sphinx"

// Only Sphinx has images, so the other rivals show their name
function drawRivalName(scared: boolean, happy: boolean) {
    characterCtx.fillStyle = scared ? "red" : happy ? "aqua" : "white"
    characterCtx.font = "bold 26px Arial"
    characterCtx.textAlign = "center"
    characterCtx.textBaseline = "middle"
    characterCtx.fillText(rivalName, characterCanvas.width / 2, characterCanvas.height / 2)
}

// COMMON SETUP
const sfx = new SFX(randInt(5)+1)
const blockGenerator = new BlockGenerator([0, 3, 4, 5, 1])
loadImgJewels(sfx.stage)

// SETUP FOR PLAYER 1 (CPU by default, replaced if manual mode is chosen)
let player1: Player = new Sphinx(document, "left", sfx, blockGenerator, 0)
player1.drawNextBlock(imgJewels)

// SETUP FOR PLAYER 2 (replaced by the chosen rival)
let player2: Player = new Sphinx(document, "right", sfx, blockGenerator, 1)
player2.drawNextBlock(imgJewels)

// SET OPPONENTS
player1.opponent = player2
player2.opponent = player1

let match = new Match(sfx, player1, player2)

// MODE SELECTION
// The match starts on click because browsers block audio until the user interacts with the page
const startOverlay = document.getElementById("start-overlay") as HTMLDivElement
const manualButton = document.getElementById("mode-manual") as HTMLButtonElement
const rivalSelect = document.getElementById("rival-select") as HTMLSelectElement
const cpuButton = document.getElementById("mode-cpu") as HTMLButtonElement

function startMatch(manual: boolean) {
    if (manual) player1 = new ManualPlayer(document, "left", sfx, blockGenerator)

    rivalName = rivalSelect.value as RivalName
    player2 = new RIVALS[rivalName](document, "right", sfx, blockGenerator, 1)

    player1.opponent = player2
    player2.opponent = player1
    match = new Match(sfx, player1, player2)

    startOverlay.remove()
    match.start()
}

manualButton.addEventListener("click", () => startMatch(true))
cpuButton.addEventListener("click", () => startMatch(false))
manualButton.focus()

// LOOPS
setInterval(() => {
    player1.loop()
    player2.loop()

    if (player1.status === PlayerStatus.PAUSE){
        match.status = MatchStatus.ENDED
    }
}, 30)

setInterval(() => {
    player1.drawNextBlock(imgJewels)
    player1.clearBoardCtx()
    player1.drawBoard(imgJewels)

    player2.drawNextBlock(imgJewels)
    player2.clearBoardCtx()
    player2.drawBoard(imgJewels)
}, 20)

let characterTick = 0

setInterval(() => {
    characterCtx.clearRect(0,0,characterCanvas.width, characterCanvas.height)
    characterTick = (characterTick+1) % 2
    const scared = player2.isScared() && player1.board.matrix[0][2] === null
    const happy = !scared && player1.isScared()

    if (rivalName === "Sphinx"){
        let resource: HTMLImageElement
        if (scared) resource = characterTick ? sphinxImgs[1] : sphinxImgs[0]
        else resource = happy ? sphinxImgs[2] : sphinxImgs[0]
        characterCtx.drawImage(resource, 0, 0, 231, 231, 0, 0, 150, 150)
    } else {
        drawRivalName(scared, happy)
    }

    // time
    const timeEl = document.getElementById("match-time") as HTMLParagraphElement
    timeEl.innerHTML = match.getTime()
}, 250)

document.addEventListener("keydown", e => {
    if (e.key === "Enter"){
        if (player1.status === PlayerStatus.PAUSE){
            sfx.nextStage()
            loadImgJewels(sfx.stage)
            blockGenerator.reset()
            match.reset()
        }
    }
})