#!/bin/zsh
# Ham glTF modelini küçültür: sadeleştirme + Draco + WebP doku
# Kullanım: optimize-models.sh <ham klasör> <çıktı klasörü> <model adı>
in="$1/$3/$3.gltf"; out="$2/$3.glb"
case $3 in
  potted_plant_01) r=0.28;; potted_plant_02) r=0.3;; book_encyclopedia_set_01) r=0.12;; chess_set) r=0.15;;
  tea_set_01) r=0.25;; dining_chair_02|desk_lamp_arm_01|modern_wooden_cabinet|wicker_basket_01|brass_vase_01) r=0.35;;
  marble_bust_01|horse_head|wooden_bowl_01|bar_chair_round_01|carrot_cake|security_camera_02|ornate_mirror_01|watering_can_metal_01) r=0.5;;
  *) r=0.9;;
esac
size=512; case $3 in sofa_03|modern_arm_chair_01|mid_century_lounge_chair|marble_bust_01|modern_coffee_table_02|modern_wooden_cabinet) size=1024;; esac
node_modules/.bin/gltf-transform optimize "$in" "$out" --compress draco --texture-compress webp --texture-size $size --simplify true --simplify-ratio $r --simplify-error 0.004 --instance false >/dev/null 2>&1 && echo "ok $3" || echo "HATA $3"
