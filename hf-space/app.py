# AMSSS Video AI — Wan 2.2 TI2V-5B
# Hugging Face Space / Gradio / ZeroGPU
# Keep "import spaces" before torch to avoid CUDA initialization issues.

import spaces
import gc
import os
import tempfile
import traceback

import gradio as gr
import torch
from PIL import Image
from diffusers import AutoencoderKLWan, WanPipeline
from diffusers.utils import export_to_video

MODEL_ID = "Wan-AI/Wan2.2-TI2V-5B-Diffusers"
FPS = 24
_pipe = None


def load_pipeline():
    global _pipe
    if _pipe is not None:
        return _pipe

    dtype = torch.bfloat16
    vae = AutoencoderKLWan.from_pretrained(
        MODEL_ID,
        subfolder="vae",
        torch_dtype=torch.float32,
    )
    _pipe = WanPipeline.from_pretrained(
        MODEL_ID,
        vae=vae,
        torch_dtype=dtype,
    )
    # Offload layers to CPU between calls to stay within shared GPU memory.
    _pipe.enable_model_cpu_offload()
    return _pipe


@spaces.GPU(duration=180)
def generate_video(
    prompt: str,
    image: Image.Image | None,
    aspect: str,
    steps: int,
    seed: int,
    progress=gr.Progress(track_tqdm=True),
):
    prompt = (prompt or "").strip()
    if len(prompt) < 8:
        raise gr.Error("Décris la scène avec au moins quelques mots.")
    if len(prompt) > 1200:
        raise gr.Error("Le prompt est trop long (1 200 caractères maximum).")

    sizes = {
        "Paysage 16:9": (832, 480),
        "Portrait 9:16": (480, 832),
        "Carré 1:1": (640, 640),
    }
    width, height = sizes.get(aspect, sizes["Paysage 16:9"])

    try:
        progress(0.05, desc="Chargement du moteur Wan 2.2…")
        pipe = load_pipeline()
        generator = torch.Generator(device="cuda").manual_seed(int(seed) if int(seed) >= 0 else torch.seed())

        # 49 frames = approximately 2 seconds at 24 fps.
        # This short test profile is deliberately conservative for ZeroGPU.
        kwargs = {
            "prompt": prompt,
            "negative_prompt": "low quality, blurry, flicker, distorted anatomy, text, watermark, static frame",
            "height": height,
            "width": width,
            "num_frames": 49,
            "num_inference_steps": int(steps),
            "guidance_scale": 5.0,
            "generator": generator,
        }
        if image is not None:
            kwargs["image"] = image.convert("RGB")

        progress(0.15, desc="Génération de la vidéo…")
        result = pipe(**kwargs)
        frames = result.frames[0]

        progress(0.92, desc="Encodage MP4…")
        fd, output_path = tempfile.mkstemp(prefix="amsss-video-", suffix=".mp4")
        os.close(fd)
        export_to_video(frames, output_path, fps=FPS)

        del result, frames
        gc.collect()
        if torch.cuda.is_available():
            torch.cuda.empty_cache()

        progress(1.0, desc="Vidéo prête.")
        return output_path, "Génération terminée · AMSSS Video AI · 2 secondes · 24 FPS"
    except gr.Error:
        raise
    except Exception as exc:
        traceback.print_exc()
        gc.collect()
        if torch.cuda.is_available():
            torch.cuda.empty_cache()
        raise gr.Error(
            "La génération n'a pas abouti. Le GPU gratuit peut être saturé ou le temps disponible insuffisant. "
            "Réessaie plus tard avec un prompt plus simple."
        ) from exc


with gr.Blocks(
    title="AMSSS Video AI",
    theme=gr.themes.Soft(
        primary_hue="emerald",
        secondary_hue="sky",
        neutral_hue="slate",
    ),
) as demo:
    gr.Markdown(
        """
        # 🎬 AMSSS Video AI
        **La technologie au service de vos ambitions.**

        Prototype de génération vidéo à partir d'un texte ou d'une image, propulsé par Wan 2.2.
        Le profil gratuit est limité à des clips courts et à un quota GPU quotidien.
        """
    )
    with gr.Row():
        with gr.Column():
            prompt = gr.Textbox(
                label="Décris la vidéo",
                placeholder="Ex. : Plan cinématographique d'une ville futuriste au coucher du soleil…",
                lines=4,
                max_lines=8,
            )
            image = gr.Image(label="Image de départ (facultatif)", type="pil")
            aspect = gr.Radio(
                ["Paysage 16:9", "Portrait 9:16", "Carré 1:1"],
                value="Paysage 16:9",
                label="Format",
            )
            steps = gr.Slider(10, 24, value=16, step=2, label="Qualité / étapes (plus élevé = plus lent)")
            seed = gr.Number(value=-1, precision=0, label="Seed (-1 = aléatoire)")
            generate = gr.Button("Générer ma vidéo", variant="primary")
        with gr.Column():
            output = gr.Video(label="Aperçu vidéo", format="mp4")
            status = gr.Textbox(label="État", interactive=False)
    generate.click(
        fn=generate_video,
        inputs=[prompt, image, aspect, steps, seed],
        outputs=[output, status],
        api_name="generate_video",
    )
    gr.Markdown(
        """
        ---
        **Moteur expérimental AMSSS.** Le modèle Wan 2.2 TI2V-5B est distribué sous licence Apache-2.0.
        La disponibilité dépend du quota ZeroGPU et de la charge de la plateforme.
        """
    )

demo.queue(max_size=3).launch()
