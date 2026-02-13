let net;
const canvas = document.getElementById('canvas-after');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

// 1. Cargar el modelo apenas abra la página
async function loadModel() {
    console.log("Cargando IA...");
    try {
        net = await bodyPix.load({
            architecture: 'MobileNetV1',
            outputStride: 16,
            multiplier: 0.75,
            quantBytes: 2
        });
        console.log("IA Lista");
    } catch (err) {
        console.error("Error cargando el modelo:", err);
    }
}
loadModel();

// 2. Escuchar la carga del archivo
document.getElementById('file-input').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const img = document.getElementById('img-before');
    img.src = URL.createObjectURL(file);

    img.onload = async () => {
        document.getElementById('loader').classList.remove('hidden');
        await processImage(img);
    };
});

// 3. El corazón de la conversión (Remover fondo)
async function processImage(imgElement) {
    if (!net) {
        alert("La IA aún se está cargando, espera un segundo.");
        return;
    }

    // Ajustar canvas al tamaño real de la imagen
    canvas.width = imgElement.naturalWidth;
    canvas.height = imgElement.naturalHeight;

    // Dibujar original para extraer datos
    ctx.drawImage(imgElement, 0, 0);
    
    // La IA analiza quién es la persona/objeto
    const segmentation = await net.segmentPerson(imgElement, {
        internalResolution: 'medium',
        segmentationThreshold: 0.7
    });

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixelData = imageData.data;

    // Recorremos los píxeles: si la IA dice que es fondo, alpha = 0
    for (let i = 0; i < segmentation.data.length; i++) {
        // El array de píxeles es [R, G, B, A, R, G, B, A...]
        // Por eso multiplicamos por 4. El +3 es el canal Alpha (transparencia).
        if (segmentation.data[i] === 0) {
            pixelData[i * 4 + 3] = 0; 
        }
    }

    // Limpiar canvas y poner la imagen con transparencia
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.putImageData(imageData, 0, 0);

    // Mostrar interfaz de edición
    document.getElementById('upload-section').classList.add('hidden');
    document.getElementById('editor-section').classList.remove('hidden');
    document.getElementById('loader').classList.add('hidden');
}