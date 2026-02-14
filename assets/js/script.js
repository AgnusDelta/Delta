let net;
const canvas = document.getElementById('canvas-result');
const ctx = canvas.getContext('2d');

async function initIA() {
    net = await bodyPix.load({
        architecture: 'MobileNetV1',
        outputStride: 16,
        multiplier: 0.75
    });
    console.log("NEURAL_NET_LOADED");
}
initIA();

document.getElementById('file-input').addEventListener('change', handleUpload);

async function handleUpload(e) {
    const file = e.target.files[0];
    if(!file) return;

    const img = document.getElementById('img-orig');
    img.src = URL.createObjectURL(file);

    img.onload = async () => {
        document.getElementById('upload-section').classList.add('hidden');
        document.getElementById('loading-section').classList.remove('hidden');
        
        // Simulación de barra de carga para el usuario
        await animateLoading();
        await processExtraction(img);
    };
}

async function animateLoading() {
    const bar = document.getElementById('progress-bar');
    for(let i = 0; i <= 100; i += 5) {
        bar.style.width = i + '%';
        await new Promise(r => setTimeout(r, 50));
    }
}

async function processExtraction(imgElement) {
    canvas.width = imgElement.naturalWidth;
    canvas.height = imgElement.naturalHeight;
    ctx.drawImage(imgElement, 0, 0);

    const segmentation = await net.segmentPerson(imgElement);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixel = imageData.data;

    for (let i = 0; i < segmentation.data.length; i++) {
        if (segmentation.data[i] === 0) {
            pixel[i * 4 + 3] = 0; // Remoción de fondo
        }
    }

    ctx.putImageData(imageData, 0, 0);
    
    document.getElementById('loading-section').classList.add('hidden');
    document.getElementById('result-section').classList.remove('hidden');
}

// Lógica de descarga
document.getElementById('download-btn').addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = 'neural_output.png';
    link.href = canvas.toDataURL();
    link.click();
});