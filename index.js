//background canvas
const canvasBackground = document.getElementById("backgroundCanvas");
const ctxB = canvasBackground.getContext("2d");

//defining the canvas element --> getting it by ID
const canvas = document.getElementById("draw");
//ctx is the drawing tool (pen) for the canvas 
const ctx = canvas.getContext("2d");

//defining an empty list for storing all the drawn shapes
const shapes = [];
const shapesList = document.getElementById("list");

//by default false to have the canvas drawn when a mouse event is registered
let drawing = false;
let tool = "brush";

//default line width
let brush_size = 3;

// global variables for shapes

let width = 0;
let height = 0;
let radiusX = 0;
let radiusY = 0;
let x = 0;
let y = 0;

let startX = 0;
let startY = 0;

let savePreview;

//variables for shape editing
let editingShape = null;


//sizing the background canvas to be window height + width
let backgroundColor = "white";
function setCanvasBackground(color){
    console.log("background schimbat");
    ctxB.fillStyle = color;
    ctxB.fillRect(0,0, canvasBackground.width,canvasBackground.height);
    
}

//automatically sizing the canvas to be container height+width
function sizeCanvas(){
    const container = document.getElementById("canvas-container");

    canvasBackground.width=container.clientWidth;
    canvasBackground.height=container.clientHeight;
    canvas.width= container.clientWidth;
    canvas.height=container.clientHeight;
    setCanvasBackground(backgroundColor);
    
}
sizeCanvas();

//assuring that when the window is resized the canvas adjust its size automatically and the drawing is not lost
window.addEventListener('resize', ()=>{
sizeCanvas();
redrawCanvas();
});

//undo + redo buttons

const undo_btn = document.getElementById("undo");
const redo_btn = document.getElementById("redo");

//history stacks 

//undoStack saves the canvas as dataURL
let undoStack = [canvas.toDataURL()];
let redoStack = [];

//getTopImg --> returns the most recent version saved in the undoStack
function getTopImg(){
    return undoStack[undoStack.length-1];
}

//variable for storing an image in order to be drawn back on the canvas
let img = new Image;
//setting the source as the most recent version of the image drawn on the canvas
let source = getTopImg();
//event listeners for undo+redo buttons
undo_btn.addEventListener("click", handleUndo);
redo_btn.addEventListener("click", handleRedo);

function handleMouseUp(){
    //after every mouseup the new canvas state is being pushed to the stack
    undoStack.push(canvas.toDataURL());
    redoStack=[];
}

//implementation for handleUndo
function handleUndo(){
    console.log("undo");
    //checking if there are any previous states of the canvas stored in the undo stack
    if(undoStack.length>1){
        //the last element added to the undoStack is being pushed in the redoStack
        redoStack.push(undoStack.pop());
        //updating the source
        source = undoStack[undoStack.length-1];
        //calling the rendering function
        renderImage();
    }
}

//implementation for handleRedo
function handleRedo(){
    console.log("redo");
    //checking if the redoStack is not empty
    if(redoStack.length>0){
        //the last element added to the redoStack is being pushed in the undoStack
        undoStack.push(redoStack.pop());
        //updateing the source
        source = undoStack[undoStack.length - 1];
        //calling the rendering function
        renderImage();
    }
}

//renderImage function
function renderImage(){
    //event listener --> onload
    img.onload = () => {
        //clearing the canvas
        ctx.clearRect(0,0,canvas.width,canvas.height);
        //drawing the image
        ctx.drawImage(img,0,0,canvas.width,canvas.height);

    }
    //starts the rendering of the new image
    img.src = source;
}

//return mouse position inside the canvas
function getMousePos(e) {
    const rect = canvas.getBoundingClientRect(); 
    return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
    };
}


//mousedown event listener
//depending on the context it will ensure: drawing, shape resizing and shape moving
canvas.addEventListener("mousedown", (e) => {
    const mouse = getMousePos(e);
    //setting the starting points x,y
    startX = mouse.x;
    startY = mouse.y;
    //if editingShape is not null --> shape editing
    if (editingShape) {
        //checks if an editing corner has been selected --> shape resizing
        currentCorner = getSelectedCorner(editingShape, mouse.x, mouse.y);
        //if no corner is selected --> shape moving
        if (!currentCorner) {
            const s = editingShape;
            //checks if the x,y coordinates of the mouse are inside the shape selected for editing
            if (mouse.x >= s.x && mouse.x <= s.x + s.canvas.width &&
                mouse.y >= s.y && mouse.y <= s.y + s.canvas.height) {
                    //setting isMoving on true
                isMoving = true;
                    //saving the distance between the current mouse position and the shapes position
                    //without saving the x,y offsets the shape would not move smoothly on the canvas
                moveOffset.x = mouse.x - s.x;
                moveOffset.y = mouse.y - s.y;
            }
        }
    } else {
        //drawing case
        drawing = true;
        if (tool === "brush") {
            //begins drawing path 
            ctx.beginPath();
            ctx.moveTo(startX, startY);
        } else {
            //if the brush tool is not selected --> saves preview for undo/redo functions
            savePreview = ctx.getImageData(0, 0, canvas.width, canvas.height);
        }
    }
});

//draws or edit according to the mouse movement
canvas.addEventListener("mousemove", (e) => {
    
    const mouse = getMousePos(e);
    //checks if there is a current editing corner selecter and if there is a shape selected for editing
    if (currentCorner && editingShape) {
        // new height and width for the selected shape for editing is being defined
        let newW = editingShape.canvas.width;
        let newH = editingShape.canvas.height;

        //new width + height is being calculated according to the selected corner
        if (currentCorner === "bottomright") {
            newW = mouse.x - editingShape.x;
            newH = mouse.y - editingShape.y;
        } else if (currentCorner === "topleft") {
            newW = (editingShape.x + editingShape.canvas.width) - mouse.x;
            newH = (editingShape.y + editingShape.canvas.height) - mouse.y;
            editingShape.x = mouse.x;
            editingShape.y = mouse.y;
        } else if (currentCorner === "topright") {
            newW = mouse.x - editingShape.x;
            newH = (editingShape.y + editingShape.canvas.height) - mouse.y;
            editingShape.y = mouse.y;
        } else if (currentCorner === "bottomleft") {
            newW = (editingShape.x + editingShape.canvas.width) - mouse.x;
            newH = mouse.y - editingShape.y;
            editingShape.x = mouse.x;
        }
        //updating the shape with the new height + width
        updateShapeSize(editingShape, newW, newH);
        //the entire canvas is being redrawn
        redrawCanvas();
    } 
    //checks if a a shape selected for editing is being moved on the canvas
    else if (isMoving && editingShape) {
        //moves the shape to the new coordinates
        editingShape.x = mouse.x - moveOffset.x;
        editingShape.y = mouse.y - moveOffset.y;
        //redraws the canvas
        redrawCanvas();
    }
    //checks if drawing is true
    else if (drawing) {
        //checks the selected tool in order to draw
        if (tool === "brush") {
            ctx.lineWidth = brush_size;
            ctx.lineCap = "round";
            ctx.lineTo(mouse.x, mouse.y);
            ctx.stroke();
        } else {
            //restores the canvas to its previous state (before drawing)
            //prevents losing any previous drawn shape
            ctx.putImageData(savePreview, 0, 0);
            ctx.beginPath();
            x = mouse.x;
            y = mouse.y;
            width = x - startX;
            height = y - startY;

            //checks the tool selected for shape drawing
            //rectangle
            if (tool === "rectangle") 
                ctx.strokeRect(startX, startY, width, height);
            //ellipse
            if (tool === "ellipse") {
                ctx.lineWidth = brush_size;
                radiusX = Math.abs(width / 2);
                radiusY = Math.abs(height / 2);
                ctx.ellipse(startX + width/2, startY + height/2, radiusX, radiusY, 0, 0, Math.PI * 2);
                ctx.stroke();
            }
            //line
            if (tool === "line") {
                ctx.lineWidth = brush_size;
                ctx.moveTo(startX, startY);
                ctx.lineTo(x, y);
                ctx.stroke();
            }
            //triangle
            if (tool === "triangle") {
                ctx.lineWidth = brush_size;
                let dx = x - startX;
                let dy = y - startY;
                let length = Math.hypot(dx, dy);
                let px = -dy / length;
                let py = dx / length;
                let distance = 150;
                let mid_x = (startX + x) / 2;
                let mid_y = (startY + y) / 2;
                let tx = mid_x + px * distance;
                let ty = mid_y + py * distance;
                ctx.moveTo(startX, startY);
                ctx.lineTo(x, y);
                ctx.lineTo(tx, ty);
                ctx.closePath();
                ctx.stroke();
            }
        }
    }
});

//stops drawing when the mouse is up
canvas.addEventListener("mouseup", () => {
    //creates the html shape element for the layers list (if a shape has been drawn on the canvas)
    if (drawing && tool !== "brush") {
        let shape;
        if (tool === "rectangle") {
            shape = createShapeCanvas("rectangle", { x1: startX, y1: startY, w: width, h: height }, ctx.strokeStyle, brush_size);
        } else if (tool === "ellipse") {
            shape = createShapeCanvas("ellipse", { x1: startX, y1: startY, w: Math.abs(width), h: Math.abs(height) }, ctx.strokeStyle, brush_size);
        } else if (tool === "line") {
            shape = createShapeCanvas("line", { x1: startX, y1: startY, x2: x, y2: y }, ctx.strokeStyle, brush_size);
        } else if (tool === "triangle") {
            shape = createShapeCanvas("triangle", { x1: startX, y1: startY, x2: x, y2: y }, ctx.strokeStyle, brush_size);
        }
        if (shape) addHTMLShape(shape);
    }
    
    //stores the change made to the canvas in the undo list
    //using the handleMouseUp function
    if (drawing || isMoving || currentCorner) {
        handleMouseUp();
    }

    //drawing and editing variables are being setted back to false or null
    drawing = false;
    isMoving = false;
    currentCorner = null;
});

//prevents drawing when the mouse leaves the canvas
canvas.addEventListener("mouseleave", () => {
    drawing = false;
});

//function changeColor is used for the color buttons 
function changeColor(color){
    //gets the color as a parameter and changes stokeStyle
    ctx.strokeStyle = color;
    console.log(color);
}

//registering the color change event --> color picker 
//changes the stroke color according to the selected color on the color picker
//uses the previous defined function for changing the stroke color
document.getElementById("pickPenColor").addEventListener("change", e =>{
    changeColor(e.target.value);});

//ellipse button
const ellipse_btn = document.getElementById("ellipse");

ellipse_btn.addEventListener("click", () =>{
    //the tool is changed to ellipse when the ellipse btn is clicked
    tool = "ellipse";
    console.log("tool elipsa");
});

//brush button
const brush_btn = document.getElementById("brush");
brush_btn.addEventListener("click", ()=>{
    tool = "brush";
})

//rectangle button
const square_btn= document.getElementById("rectangle");

square_btn.addEventListener("click", ()=>{
    tool = "rectangle";
    console.log("rectangle tool");
});

//triangle button

const triangle_btn= document.getElementById("triangle");

triangle_btn.addEventListener("click", ()=>{
    tool = "triangle";
    console.log("triangle tool");
});

//line button

const line_btn= document.getElementById("line");

line_btn.addEventListener("click", ()=>{
    tool = "line";
    console.log("line tool");
});

//brush size adjusting

const size = document.getElementById("size_slide");
//getting the changed value on the slide
size.oninput = function(){
    //updating the brush size with the selected value
    //parsing the value from the slider to int (they are being received as string from the html input)
    brush_size = parseInt(this.value);
}

//png + jpeg export 

//getting the buttons from html 
const png_btn =document.getElementById("png");
const jpeg_btn = document.getElementById("jpeg");

//event listeners for the export buttons
png_btn.addEventListener("click", function(e){
    completeImgExport("png");
});

jpeg_btn.addEventListener("click", function(e){
    completeImgExport("jpeg");
});

//receives the image data url ++ the filename for download
function export_img(data, filename){
    //creating a link
    var a = document.createElement('a');
    //setting the href with the received data
    a.href = data;
    //downloading with the received filename (it also tells the browser to not open the link and download it instead)
    a.download = filename;
    //the link is added to the page 
    document.body.appendChild(a);
    //automatically clicked --> triggers the download
    a.click();
};

//completeImgExport receives as parameter the type for export
function completeImgExport(type){
    //creating a temporary canvas (having the same w+h as the drawing canvas)
    const temp = document.createElement("canvas");
    temp.width = canvas.width;
    temp.height = canvas.height;
    //setting the context to the temporary canvas
    const ctx_temp = temp.getContext("2d");
    //drawing the backgroung from the background canvas
    ctx_temp.drawImage(canvasBackground,0,0);
    //drawing the canvas used for drawing on top of the background on the temp canvas
    ctx_temp.drawImage(canvas,0,0);
    //converting the image to data string at 100% quality
    const data_url = temp.toDataURL("image/" + type, 1.0);
    //calling the export function with the converted data url and sets the file type  
    export_img(data_url,`drawing.${type}`);
}


//background color change
//a second canvas placed underneath the main drawing canvas is being used as background
//the background color is being changed using a color picker
document.getElementById("pickBGColor")
.addEventListener("change", e =>{
   backgroundColor = e.target.value;
   
   setCanvasBackground(backgroundColor);
});


//function for storing all the shapes drawn on the canvas 
//creates a "mini canvas" for every shapw that is drawn
function createShapeCanvas(type,params,color,lineWidth){
    //math.abs --> turns negative values to positive
    //preparing the mini canvas size
    let w = params.w || Math.abs(params.x2 - params.x1);
    let h = params.h || Math.abs(params.y2 - params.y1);

    //avoind errors if the mouse is only clicked without actually drawing anything
    w = Math.max(1,w);
    h= Math.max(1,h);

    //creating the mini canvas for preview
    
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;

    const ctxS = c.getContext("2d");
    ctxS.strokeStyle = color;
    ctxS.lineWidth = lineWidth;
    ctxS.lineCap = "round";

    ctxS.beginPath();

    //drawing the shapes on the preview
    if(type === "rectangle"){
        ctxS.strokeRect(0,0,w,h);
    }

    else if(type === "ellipse"){
        ctxS.ellipse(w/2, h/2, w/2, h/2, 0,0, Math.PI *2);
        ctxS.stroke();

    }

    else if(type === "line"){
        ctxS.moveTo(0,0);
        ctxS.lineTo(w,h);
        ctxS.stroke();
    }
    
    else if(type === "triangle"){
        ctxS.moveTo(w / 2, 0);  
        ctxS.lineTo(0, h);      
        ctxS.lineTo(w, h);     
        ctxS.closePath();
        ctxS.stroke();
    }

    //saving all the info about the shape in a shapeObj
    const shapeObj = {
        type: type,
        canvas: c,
        params: params,
        color: color,
        lineWidth: lineWidth,
        x: params.x1 || params.x,
        y: params.y1 || params.y
    };

    //pushing the shapeObj in the shapes list
    shapes.push(shapeObj);
    //returns the shapeObj
    return shapeObj;
}

//function for adding all shapes to the html list

function addHTMLShape(shape){
    //creating the html element
    const elem = document.createElement("div");
    //"flex" --> the name+preview+delete btn are in a horizontal line side by side
    elem.style.display = "flex";
    
    //elem.appendChild(shape.canvas);
        //not working properly --> not attached to the list 

    //adding the shape name
    const name = document.createElement("span");
    name.textContent = shape.type;
    name.style.marginRight = "8px";

    const edit = document.createElement("button");
    edit.textContent = "Edit";
    edit.style.display = "block";
    edit.addEventListener("click", ()=>{
        editShape(shape);
    });

    //adding the delete button for the shape
    const del = document.createElement("button");
    del.textContent = "Delete";
    del.style.display  ="block";
    del.addEventListener("click", ()=>{
        //function that erases the shape from the canvas
        deleteShape(shape);
    });

    //adding all the defined elements to the div
    elem.appendChild(name);
    elem.appendChild(edit);
    elem.appendChild(del);
    //adding the list element to the list and the html
    shapesList.appendChild(elem);
    shape.uiElement = elem;
}

//delete button from the layers list 
function deleteShape(shape){
    const index = shapes.indexOf(shape);
    if(index>=0) 
    shapes.splice(index,1);
    shape.uiElement.remove();
    //after the shape is being removed the canvas is redrawn
    redrawCanvas();
    console.log("canvas redesenat");
}

//edit shape from layers list button
function editShape(shape){
    console.log("edit shape");
    if(editingShape===shape){
        editingShape=null;
    }
    else{
        editingShape=shape;
    }
    redrawCanvas();
}

//redraw canvas function
function redrawCanvas(){
    
    const canvas_main = document.getElementById("draw");
    const ctx = canvas_main.getContext("2d");
    //clearing the canvas
    ctx.clearRect(0,0, canvas_main.width, canvas_main.height);

    //redraws the canvas using the shapes saved in the list
    shapes.forEach(shape =>{
        if (shape.canvas && shape.canvas.width>0 && shape.canvas.height>0){
            ctx.drawImage(shape.canvas, shape.x, shape.y);
            //if the redrawn shape has been selected for editing it will be rendered with editing corners
            if(shape === editingShape){
                
                drawEditCorners(ctx, shape);
            }
            
        }
        
    });
}

//variables for editing and moving the shapes on canvas
let currentCorner = null;
let isMoving = false;
let moveOffset = {x: 0, y:0};

//draw edit corners function
function drawEditCorners(ctx, shape){
    //defines size of the corners
    const s = 8;
    //w + h of the selected shape
    const w = shape.canvas.width;
    const h = shape.canvas.height;

    //color + line width
    ctx.strokeStyle = "#007bff";
    ctx.lineWidth = 1;

    //drawing a dashed line around the shape
    ctx.setLineDash([5,5]);
    //draws the edit rectangle according to the shape size
    ctx.strokeRect(shape.x,shape.y, w, h);
    //resets the line style back to continous (prevents drawing with dashed lines after editing)
    ctx.setLineDash([]);

    //defining the 4 corners
    const corners = [
        //top left
        {x: shape.x, y: shape.y},
        //top right
        {x: shape.x + w, y: shape.y},
        //bottom left
        {x: shape.x, y: shape.y + h},
        //bottom right
        {x: shape.x + w, y: shape.y + h}
    ];

    //drawing the control corners
    ctx.fillStyle = "white";
    corners.forEach(corner =>{
        //fills the square shape defined for editing corners
        // s/2 is being subtracted (half of the size) --> the centre of the square will be placed exactly on the shape's corner
        ctx.fillRect(corner.x - s/2, corner.y - s/2, s,s);
        //draws the outline
        ctx.strokeRect(corner.x - s/2, corner.y - s/2, s,s);
    });
}

//function for returning the selected editing corner
function getSelectedCorner(shape, mouseX, mouseY){
    //s --> safe zone arrond the corners 10px 
    const s = 10;
    const w = shape.canvas.width;
    const h = shape.canvas.height;

    //defing the corners + calculating the coordinates
    const corners = {
        //origin point
        "topleft":     { x: shape.x,     y: shape.y },
        //origin + width
        "topright":    { x: shape.x + w, y: shape.y },
        //origin + height
        "bottomleft":  { x: shape.x,     y: shape.y + h },
        //origin + width + height
        "bottomright": { x: shape.x + w, y: shape.y + h }
    }

    for(let i in corners){
        const c = corners[i]; //coordinates set for the selected corner
        //checks if the mouse is still in the control area of corner on both x and y axes
        if(mouseX >= c.x - s && mouseX <= c.x + s &&
            mouseY >= c.y - s && mouseY <= c.y + s) 
        {
            //returns which corner has been selected --> ex:"topleft"
            return i; 
        }
    }
    //returns null if none of the previous conditions are true
    return null;
}

//function for updating the size of a shape 
function updateShapeSize(shape, newW, newH){
    //checks if there is a shape selected
    if (!shape) return;
    //setting the new width and height of the shape 
    //math.abs is used for avoiding a negative value
    //math.max is used for avoiding a value smaller than 1
    //this action automatically erases what was previously drawn on the canvas
    shape.canvas.width = Math.max(1, Math.abs(newW));
    shape.canvas.height = Math.max(1, Math.abs(newH));

    //adjusting the mini canvas the same way 
    const ctxS = shape.canvas.getContext("2d");
    ctxS.strokeStyle = shape.color;
    ctxS.lineWidth = shape.lineWidth;
    ctxS.lineCap = "round";

    //using w and h for getting the new width and height of the shape
    const w = shape.canvas.width;
    const h = shape.canvas.height;
    
    //redrawing the preview shapes for the layers list adjusted to the new dimensions
    ctxS.beginPath();
    if (shape.type === "rectangle") {
        ctxS.strokeRect(0, 0, w, h);
    } else if (shape.type === "ellipse") {
        ctxS.ellipse(w/2, h/2, w/2, h/2, 0, 0, Math.PI * 2);
        ctxS.stroke();
    }else if(shape.type === "line"){
        ctxS.moveTo(0, 0);
        ctxS.lineTo(w, h);
        ctxS.stroke();
    }else if(shape.type === "triangle"){
        ctxS.moveTo(w / 2, 0);  
        ctxS.lineTo(0, h);      
        ctxS.lineTo(w, h);     
        ctxS.closePath();
        ctxS.stroke();
    }
}


//SVG
//svg export

//svg button
const svg_btn = document.getElementById("svg");
//setting the click event listener
svg_btn.addEventListener("click", exportSVG);

//function that generates the svg shape
function generateSVG() {
   //sets the svg file --> using the width and height of the canvas used for drawing
    let svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${canvas.width} ${canvas.height}">`;

    //sets the default background of the svg file (a white rectangle)
    svgContent += `<rect width="100%" height="100%" fill="${backgroundColor || 'white'}" />`;

   //loop for every shape saved in the shapes list
    shapes.forEach(shape => {
        //gets the shape's attributes (color, stroke width, width, height)
        const color = shape.color;
        const strokeWidth = shape.lineWidth;
        const w = shape.canvas.width;
        const h = shape.canvas.height;
        //checks the shape type and adds the svg content
        if (shape.type === "rectangle") {
            svgContent += `<rect x="${shape.x}" y="${shape.y}" width="${w}" height="${h}" stroke="${color}" stroke-width="${strokeWidth}" fill="none" />`;
        } 
        else if (shape.type === "ellipse") {
            
            svgContent += `<ellipse cx="${shape.x + w/2}" cy="${shape.y + h/2}" rx="${w/2}" ry="${h/2}" stroke="${color}" stroke-width="${strokeWidth}" fill="none" />`;
        } 
        else if (shape.type === "line") {
            svgContent += `<line x1="${shape.x}" y1="${shape.y}" x2="${shape.x + w}" y2="${shape.y + h}" stroke="${color}" stroke-width="${strokeWidth}" />`;
        }
        else if (shape.type === "triangle") {
            
            const p1 = `${shape.x + w/2},${shape.y}`;     
            const p2 = `${shape.x},${shape.y + h}`;       
            const p3 = `${shape.x + w},${shape.y + h}`;   
            svgContent += `<polygon points="${p1} ${p2} ${p3}" stroke="${color}" stroke-width="${strokeWidth}" fill="none" />`;
        }
    });

    //closes the svg tag
    svgContent += `</svg>`;
    //returns the generated svg content
    return svgContent;
}

//export function for the svg fiole
function exportSVG() {
    //gets the svg code and stores it in a variable 
    const svgString = generateSVG();
    
    //creates a blob (binary large object==virtual file in the browser that stores the svg text)

    const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    //creates a temporary url address for the blob
    const url = URL.createObjectURL(blob);
    
    //using the image export function --> creates a link and clicks it automatically for downloading
    export_img(url, "desen.svg");
    
   //deleting the previously created URL object 
    URL.revokeObjectURL(url);
}