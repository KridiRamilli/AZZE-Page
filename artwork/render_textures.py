"""Generate the laboratory's monitor graphics and book lettering."""
from pathlib import Path
import argparse
import math

from PIL import Image, ImageDraw, ImageFont, ImageFilter

FONT = Path('C:/Windows/Fonts')
SIZE = (1024, 672)

def font(size, bold=False):
    return ImageFont.truetype(str(FONT / ('arialbd.ttf' if bold else 'arial.ttf')), size)

def color_at(stops, t):
    t = min(1, max(0, t)) * (len(stops) - 1)
    i = min(len(stops) - 2, int(t))
    return tuple(round(a + (b - a) * (t - i)) for a, b in zip(stops[i], stops[i + 1]))

def panel():
    image = Image.new('RGB', SIZE)
    palette = [(100, 112, 196), (73, 86, 171), (100, 110, 195), (132, 135, 210)]
    image.putdata([color_at(palette, v * .72 + u * .28)
                   for v in (y / (SIZE[1] - 1) for y in range(SIZE[1]))
                   for u in (x / (SIZE[0] - 1) for x in range(SIZE[0]))])
    return image

def azze_mark(draw, x, y, scale=1):
    def shape(points, color):
        draw.polygon([(x + a * scale, y + b * scale) for a,b in points], fill=color)
    shape([(2, 65), (36, 12), (47, 12), (53, 25), (24, 69), (6, 71)], '#bf88f5')
    shape([(36, 12), (53, 9), (91, 65), (85, 72), (68, 70), (43, 33)], '#79e6fa')
    shape([(20, 53), (48, 42), (66, 51), (20, 67)], '#a8a1fe')

def gradient_point(x, z):
    return (432 + x * (249 + 51 * z) + 21*z,
            512 - x*x*(145 + 25*z) + 53*z - 18*x)

def descent(output):
    image = panel().convert('RGBA')
    glow = Image.new('RGBA', SIZE)
    effects = ImageDraw.Draw(glow)
    effects.line([gradient_point(-1 + x/50, .58) for x in range(101)], fill='#79e2ffda', width=19)
    x, y = gradient_point(0, .61)
    effects.ellipse((x-34,y-17,x+34,y+17), fill='#62ffffe5')
    image.alpha_composite(glow.filter(ImageFilter.GaussianBlur(16)))
    draw = ImageDraw.Draw(image)
    draw.line([(47, 132), (72, 132)], fill='#e7eaff', width=2)
    azze_mark(draw, 68, 40, .96)
    draw.text((170, 49), 'AZZE', font=font(72, True), fill='#ffffff')
    draw.text((812, 64), 'AI Research Lab', font=font(22, True), fill='#eff4ff')
    draw.rounded_rectangle((756,153,967,348), 18, outline='#b5c2fa', width=2, fill='#6679b1')
    for i, word in enumerate(['Optimize','Train','Evaluate']):
        yy = 176 + i*54
        draw.line([(773, yy+15),(784, yy+24),(797, yy+4)], fill='#95f5ff', width=6, joint='curve')
        draw.text((808,yy), word, font=font(24, True), fill='white')
    draw.rounded_rectangle((336,210,590,274), 16, outline='#bdcaff', width=2, fill='#6578bf')
    draw.text((356,227),'Gradient Descent',font=font(27,True),fill='white')
    draw.line([(86,594),(86,259)], fill='#edf5ff', width=4)
    draw.line([(86,594),(831,594)], fill='#edf5ff', width=4)
    draw.line([(78,273),(86,258),(94,273)], fill='#edf5ff', width=3)
    draw.line([(815,586),(831,594),(815,601)], fill='#edf5ff', width=3)
    draw.text((57,216),'L(θ)',font=font(29),fill='white')
    draw.text((842,576),'θ',font=font(28),fill='white')
    colors = [(221,153,251),(155,132,252),(95,170,255),(86,244,248)]
    grid = Image.new('RGBA', SIZE)
    lines = ImageDraw.Draw(grid)
    for zi in range(13):
        z0 = -1 + zi/6
        for j in range(58):
            a = -1 + j/29
            b = -1 + (j+1)/29
            lines.line([gradient_point(a,z0),gradient_point(b,z0)],
                       fill=(*color_at(colors,j/57),177), width=3)
    for j in range(25):
        xx=-1+j/12
        lines.line([gradient_point(xx,-1),gradient_point(xx,1)],
                   fill=(*color_at(colors,j/24),151),width=2)
    image.alpha_composite(grid)
    draw = ImageDraw.Draw(image)
    path = [gradient_point(-.95 + index*.102, .62) for index in range(10)]
    draw.line(path, fill='#fcf4ff', width=5)
    for xx, yy in path:
        draw.ellipse((xx-9,yy-9,xx+9,yy+9), fill='#ffffff')
    draw.ellipse((x-32,y-12,x+32,y+12),outline='#c8ffff',width=4)
    image.convert('RGB').save(output/'gradient.png')

def cnn(output):
    image = panel()
    draw = ImageDraw.Draw(image)
    draw.text((57,43),'CNN',font=font(69,True),fill='white')
    groups = [(81, 215, 7, '#86dfff', '#4d9cda', '#c9f2ff'),
              (316, 183, 5, '#b294f6', '#7e69d7', '#e0c8ff'),
              (522, 140, 4, '#b5bffd', '#7f8bd8', '#e2e7ff'),
              (694, 107, 3, '#9ae9ff', '#5fabc9', '#cff7ff'),
              (858, 79, 1, '#f4bff5', '#a674cd', '#ffe3ff')]
    for left, h, count, front, side, top in groups:
        y = 319 - h/2
        for i in range(count):
            x = left + i*23
            w = 28 if count > 1 else 60
            draw.polygon([(x,y),(x+46,y-28),(x+w+46,y-28),(x+w,y)],fill=top)
            draw.polygon([(x+w,y),(x+w+46,y-28),(x+w+46,y+h-28),(x+w,y+h)],fill=side)
            draw.rectangle((x,y,x+w,y+h),fill=front)
            draw.line([(x+1,y+h),(x+1,y),(x+45,y-27)],fill=top,width=3)
    draw.text((77,545),'Conv   →   ReLU   →   Pool   →   FC',font=font(42,True),fill='#fbfaff')
    image.save(output/'cnn.png')

def main(output):
    output.mkdir(parents=True, exist_ok=True)
    descent(output)
    cnn(output)
    captions = [('deep','Deep Learning','#302866'),
                ('optimization','Optimization','#f5ecff'),
                ('notebook','AI\nResearch','#302866'),
                ('jar','AZZE','#5a567f')]
    for name, label, tint in captions:
        image=Image.new('RGBA',(640,256))
        draw=ImageDraw.Draw(image)
        draw.multiline_text((320,128),label,anchor='mm',align='center',spacing=2,
                            font=font(81, name != 'optimization'),fill=tint)
        image.save(output/(name+'.png'))

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('destination', type=Path)
    main(parser.parse_args().destination)

