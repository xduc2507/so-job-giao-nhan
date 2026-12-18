#!/bin/sh
# Sinh src/css/99y-bai.css (giao diện Bãi container) từ tools/bai-goc.css. Chạy ở thư mục gốc: sh tools/bai-sinh.sh
# P            -> html.th-bai body + 4 :not(#id)        (đè được lớp gốc)
# P.ten-lop   -> như trên nhưng chỉ khi body có lớp đó (P.space-mine = đang ở Việc riêng, P.has-detail = đang mở phiếu lô)
perl -pe 's/(?<![A-Za-z0-9_#-])P\.([a-z][a-z-]*)/html.th-bai body.$1:not(#_a):not(#_b):not(#_c):not(#_d)/g; s/(?<![A-Za-z0-9_#-])P(?=[ {:])/html.th-bai body:not(#_a):not(#_b):not(#_c):not(#_d)/g' tools/bai-goc.css > src/css/99y-bai.css
