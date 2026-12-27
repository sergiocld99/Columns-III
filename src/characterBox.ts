import Player from "./player/player";

// Box that shows how a CPU player feels
export default class CharacterBox {
    private canvas: HTMLCanvasElement
    private ctx: CanvasRenderingContext2D
    private name = ""
    private imgs: HTMLImageElement[] = []
    private tick = 0

    constructor(canvas: HTMLCanvasElement){
        this.canvas = canvas
        this.ctx = canvas.getContext("2d")!
    }

    // 1: normal, 2: scared, 3: happy
    load(name: string){
        this.name = name
        this.imgs = [1, 2, 3].map(i => {
            let img = new Image()
            img.src = `gfx/${name.toLowerCase()}-${i}.png`
            return img
        })
    }

    show(){
        this.canvas.hidden = false
    }

    draw(player: Player, opponent: Player){
        if (this.canvas.hidden) return

        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
        this.tick = (this.tick+1) % 2
        const scared = player.isScared() && opponent.board.matrix[0][2] === null
        const happy = !scared && opponent.isScared()

        // missing images fall back to the normal one, and then to the name
        const isLoaded = (img: HTMLImageElement) => img.naturalWidth > 0
        let wanted = happy ? this.imgs[2] : this.imgs[0]
        if (scared && (this.tick || !player.alternatesWhenScared)) wanted = this.imgs[1]
        const resource = [wanted, this.imgs[0]].find(isLoaded)

        if (resource) this.drawImg(resource)
        else this.drawName(scared, happy)
    }

    // Accepts any image size: fills the box with the centered square of the image, without distortion
    private drawImg(img: HTMLImageElement){
        const side = Math.min(img.naturalWidth, img.naturalHeight)
        const sx = (img.naturalWidth - side) / 2
        const sy = (img.naturalHeight - side) / 2
        this.ctx.drawImage(img, sx, sy, side, side, 0, 0, this.canvas.width, this.canvas.height)
    }

    // Used when the character has no images
    private drawName(scared: boolean, happy: boolean){
        this.ctx.fillStyle = scared ? "red" : happy ? "aqua" : "white"
        this.ctx.font = "bold 26px Arial"
        this.ctx.textAlign = "center"
        this.ctx.textBaseline = "middle"
        this.ctx.fillText(this.name, this.canvas.width / 2, this.canvas.height / 2)
    }
}
