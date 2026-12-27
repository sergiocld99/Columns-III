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
import Anubis from "./player/enemies/anubis";
import Bat from "./player/enemies/bat";
import Skeleton from "./player/enemies/skeleton";
import Chest from "./player/enemies/chest";
import Ghost from "./player/enemies/ghost";
import Snake from "./player/enemies/snake";
import Zombi from "./player/enemies/zombi";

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
let rivalImgs: HTMLImageElement[] = []

// 1: normal, 2: scared, 3: happy
function loadRivalImgs(name: string) {
    rivalImgs = [1, 2, 3].map(i => {
        let img = new Image()
        img.src = `gfx/${name.toLowerCase()}-${i}.png`
        return img
    })
}

// Rivals available for player 2, from level 1 to 12 (keys match the options of the rival selector)
const RIVALS = { Spider, Bat, Skeleton, Chest, Ghost, Snake, Zombi, Scorpion, Witch, Mommy, Sphinx, Anubis }
type RivalName = keyof typeof RIVALS
let rivalName: RivalName = "Anubis"
let cpu1Name: RivalName = "Sphinx"
loadRivalImgs(rivalName)

// Accepts any image size: fills the box with the centered square of the image, without distortion
function drawRivalImg(img: HTMLImageElement) {
    const side = Math.min(img.naturalWidth, img.naturalHeight)
    const sx = (img.naturalWidth - side) / 2
    const sy = (img.naturalHeight - side) / 2
    characterCtx.drawImage(img, sx, sy, side, side, 0, 0, characterCanvas.width, characterCanvas.height)
}

// Used when the rival has no images
function drawRivalName(scared: boolean, happy: boolean) {
    characterCtx.fillStyle = scared ? "red" : happy ? "aqua" : "white"
    characterCtx.font = "bold 26px Arial"
    characterCtx.textAlign = "center"
    characterCtx.textBaseline = "middle"
    characterCtx.fillText(rivalName, characterCanvas.width / 2, characterCanvas.height / 2)
}

// COMMON SETUP
const sfx = new SFX(randInt(5)+1)

// Order in which the colors are added: a match with N colors uses the first N
const COLORS = [0, 3, 4, 5, 1, 2]
const blockGenerator = new BlockGenerator(COLORS.slice(0, 5))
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

const match = new Match(sfx, player1, player2)

// MODE SELECTION
// The match starts on click because browsers block audio until the user interacts with the page
const startOverlay = document.getElementById("start-overlay") as HTMLDivElement
const manualButton = document.getElementById("mode-manual") as HTMLButtonElement
const rivalSelect = document.getElementById("rival-select") as HTMLSelectElement
const colorSelect = document.getElementById("color-select") as HTMLSelectElement
const cpu1Select = document.getElementById("cpu1-select") as HTMLSelectElement
const cpuButton = document.getElementById("mode-cpu") as HTMLButtonElement

function setRival(name: RivalName) {
    rivalName = name
    loadRivalImgs(name)
    player2 = new RIVALS[name](document, "right", sfx, blockGenerator, 1)

    player1.opponent = player2
    player2.opponent = player1
    match.setPlayers(player1, player2)
}

// next level, or null if the current rival is the last one
function getNextRival(): RivalName | null {
    const names = Object.keys(RIVALS) as RivalName[]
    return names[names.indexOf(rivalName) + 1] ?? null
}

// same options as the rival selector
cpu1Select.innerHTML = rivalSelect.innerHTML
cpu1Select.value = cpu1Name

// END OF MATCH
const endMessage = document.getElementById("end-message") as HTMLDivElement
const endTitle = document.getElementById("end-title") as HTMLParagraphElement
const endHint = document.getElementById("end-hint") as HTMLParagraphElement

function showEndMessage() {
    const nextRival = getNextRival()

    if (!(player1 instanceof ManualPlayer)) {
        endTitle.textContent = player2.hasLost ? `Ganó ${cpu1Name} (izquierda)` : `Ganó ${rivalName} (derecha)`
        endHint.textContent = "Enter: otra partida"
    } else if (!player2.hasLost) {
        endTitle.textContent = "Perdiste"
        endHint.textContent = `Enter: revancha contra ${rivalName}`
    } else if (nextRival) {
        endTitle.textContent = "¡Ganaste!"
        endHint.textContent = `Enter: siguiente rival, ${nextRival}`
    } else {
        endTitle.textContent = "¡Completaste el juego!"
        endHint.textContent = `Enter: otra partida contra ${rivalName}`
    }

    endMessage.hidden = false
}

function startMatch(manual: boolean) {
    // before creating the players, because they take their first blocks from the generator
    blockGenerator.setColors(COLORS.slice(0, Number(colorSelect.value)))

    if (manual) player1 = new ManualPlayer(document, "left", sfx, blockGenerator)
    else {
        cpu1Name = cpu1Select.value as RivalName
        player1 = new RIVALS[cpu1Name](document, "left", sfx, blockGenerator, 0)
    }

    setRival(rivalSelect.value as RivalName)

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

    if (player1.status === PlayerStatus.PAUSE && match.status !== MatchStatus.ENDED){
        match.status = MatchStatus.ENDED
        showEndMessage()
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

    // missing images fall back to the normal one, and then to the name
    const isLoaded = (img: HTMLImageElement) => img.naturalWidth > 0
    let wanted = happy ? rivalImgs[2] : rivalImgs[0]
    if (scared && (characterTick || !player2.alternatesWhenScared)) wanted = rivalImgs[1]
    const resource = [wanted, rivalImgs[0]].find(isLoaded)

    if (resource) drawRivalImg(resource)
    else drawRivalName(scared, happy)

    // time
    const timeEl = document.getElementById("match-time") as HTMLParagraphElement
    timeEl.innerHTML = match.getTime()
}, 250)

document.addEventListener("keydown", e => {
    if (e.key === "Enter"){
        if (player1.status === PlayerStatus.PAUSE){
            endMessage.hidden = true
            sfx.nextStage()
            loadImgJewels(sfx.stage)
            blockGenerator.reset()

            // in manual mode, winning leads to the next level
            const nextRival = getNextRival()
            if (player1 instanceof ManualPlayer && player2.hasLost && nextRival) setRival(nextRival)

            match.reset()
        }
    }
})