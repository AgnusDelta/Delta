let net;
const canvas = document.getElementById('canvas-result');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

// 1. Inicialización con Feedback
async function initIA() {
    try {
        console.log("Cargando Red Neuronal...");
        net = await bodyPix.load({
            architecture: 'MobileNetV1',
            outputStride: 16,
            multiplier: 0.75,
            quantBytes: 2
        });
        console.log("SISTEMA_ONLINE");
    } catch (err) {
        console.error("ERROR_CARGA_IA:", err);
    }
}
initIA();

document.getElementById('file-input').addEventListener('change', handleUpload);

async function handleUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    // Crear imagen temporal para procesar
    const img = new Image();
    img.src = URL.createObjectURL(file);
    img.crossOrigin = "anonymous"; // EVITA EL ERROR DE DESCARGA (Tainted Canvas)

    img.onload = async () => {
        document.getElementById('img-orig').src = img.src;
        document.getElementById('upload-section').classList.add('hidden');
        document.getElementById('loading-section').classList.remove('hidden');
        
        // Simulación visual del proceso
        await animateLoading();
        
        // Ejecutar extracción
        await processExtraction(img);
    };
}

async function animateLoading() {
    const bar = document.getElementById('progress-bar');
    return new Promise(resolve => {
        let width = 0;
        const interval = setInterval(() => {
            if (width >= 100) {
                clearInterval(interval);
                resolve();
            } else {
                width += 10;
                bar.style.width = width + '%';
            }
        }, 100);
    });
}

async function processExtraction(imgElement) {
    if (!net) {
        alert("CRITICAL_ERROR: IA NO CARGADA");
        return;
    }

    canvas.width = imgElement.naturalWidth;
    canvas.height = imgElement.naturalHeight;
    ctx.drawImage(imgElement, 0, 0);

    try {
        const segmentation = await net.segmentPerson(imgElement);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const pixel = imageData.data;

        for (let i = 0; i < segmentation.data.length; i++) {
            if (segmentation.data[i] === 0) {
                pixel[i * 4 + 3] = 0; // REMOVER FONDO
            }
        }

        ctx.putImageData(imageData, 0, 0);
        
        // MOSTRAR RESULTADOS
        document.getElementById('loading-section').classList.add('hidden');
        document.getElementById('result-section').classList.remove('hidden');
    } catch (err) {
        console.error("ERROR_EXTRACCIÓN:", err);
    }
}

// 2. CORRECCIÓN DEL BOTÓN DE DESCARGA
document.getElementById('download-btn').addEventListener('click', () => {
    try {
        const link = document.createElement('a');
        link.download = 'neural_output.png';
        // Convertir canvas a Blob es más seguro que toDataURL
        canvas.toBlob((blob) => {
            const url = URL.createObjectURL(blob);
            link.href = url;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }, 'image/png');
    } catch (err) {
        alert("ERROR_DE_PERMISOS: El navegador bloqueó la descarga.");
    }
});