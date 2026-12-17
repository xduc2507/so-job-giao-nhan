#!/bin/sh
# Sinh src/css/99u-kinh-sau.css từ tools/kinh-sau-goc.css (Liquid Glass "Kính sâu"). Chạy ở thư mục gốc dự án.
I='not(#_a):not(#_g):not(#_t):not(#_l):not(#_q):not(#_k):not(#_r):not(#_y):not(#_u2)'
perl -pe "s/(?<![A-Za-z0-9_#-])G\.space-mine/html.sjg:not(.kinh-duc):not(#_u1) body.space-mine:$I/g; s/(?<![A-Za-z0-9_#-])G(?=[ {:])/html.sjg:not(.kinh-duc):not(#_u1) body:$I/g; s/(?<![A-Za-z0-9_#-])Q(?=[ {:])/html.sjg:not(#_u1) body:$I/g" tools/kinh-sau-goc.css > src/css/99u-kinh-sau.css
