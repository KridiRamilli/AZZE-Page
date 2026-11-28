"""Package Blender's RGB renders for the website."""
import argparse
import json
from pathlib import Path
import shutil
from PIL import Image

def save_image(source, target, quality):
    with Image.open(source) as image:
        image.convert('RGB').save(target, 'WEBP', quality=quality, method=4)

def main(source, target):
    target.mkdir(parents=True, exist_ok=True)
    metadata = json.loads((source/'layout.json').read_text(encoding='utf-8'))
    for name, layout in metadata.items():
        directory = target/name
        directory.mkdir(exist_ok=True)
        save_image(source/(name+'-hero.png'), target/(name+'-hero.webp'), 96)
        save_image(source/(name+'-cleared.png'), target/(name+'-cleared.webp'), 93)
        for i in range(1, layout['frames']+1):
            image = f'{i:02d}'
            save_image(source/name/(image+'.png'), directory/(image+'.webp'), 86)
    for name in ('processor.glb','layout.json'):
        shutil.copyfile(source/name, target/name)

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('source', type=Path)
    parser.add_argument('target', type=Path)
    args=parser.parse_args()
    main(args.source,args.target)

