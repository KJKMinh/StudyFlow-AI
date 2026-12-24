export interface SampleLecture {
  id: string;
  subjectName: string;
  shortTag: string;
  description: string;
  color: string;
  rawMarkdown: string;
}

export const SAMPLE_LECTURES: SampleLecture[] = [
  {
    id: 'sample-triet-hoc',
    subjectName: 'Triết học Mác - Lênin',
    shortTag: 'Đại cương • 3 tín chỉ',
    description: 'Chủ nghĩa duy vật biện chứng, mối quan hệ vật chất - ý thức, hai nguyên lý và ba quy luật cơ bản.',
    color: 'from-violet-600 to-indigo-600',
    rawMarkdown: `# Chương 1: Vật chất và Ý thức trong Chủ nghĩa duy vật biện chứng

## 1. Định nghĩa vật chất của V.I. Lênin
Vật chất là một phạm trù triết học dùng để chỉ thực tại khách quan được đem lại cho con người trong cảm giác, được cảm giác của chúng ta chép lại, chụp lại, phản ánh và tồn tại không lệ thuộc vào cảm giác.
- Thuộc tính cơ bản nhất của vật chất là tồn tại khách quan (tồn tại độc lập với ý thức con người).
- Phương thức tồn tại của vật chất là vận động; không có vật chất không vận động và không có vận động tách rời vật chất.
- Hình thức tồn tại của vật chất là không gian và thời gian.

## 2. Nguồn gốc và bản chất của ý thức
Ý thức có hai nguồn gốc chính: nguồn gốc tự nhiên (bộ óc người và thế giới khách quan tác động lên bộ óc tạo nên sự phản ánh) và nguồn gốc xã hội (lao động và ngôn ngữ).
- Lao động giúp con người cải tạo thế giới, hoàn thiện giác quan và bộ óc.
- Ngôn ngữ là "vỏ vật chất của tư duy", giúp khái quát hóa, trừu tượng hóa và truyền đạt kinh nghiệm.
- Bản chất của ý thức là hình ảnh chủ quan của thế giới khách quan, là sự phản ánh tích cực, tự giác và sáng tạo.

## 3. Mối quan hệ biện chứng giữa vật chất và ý thức
Vật chất quyết định ý thức về nguồn gốc, nội dung, bản chất và sự vận động phát triển. Ngược lại, ý thức có tính độc lập tương đối và tác động trở lại vật chất thông qua hoạt động thực tiễn của con người.
- Ý thức đúng đắn thúc đẩy sự phát triển; ý thức sai lầm kìm hãm sự phát triển.
- Ý nghĩa phương pháp luận: Phải tôn trọng tính khách quan kết hợp phát huy tính năng động chủ quan.

# Chương 2: Hai nguyên lý và Ba quy luật của phép biện chứng duy vật

## 1. Nguyên lý về mối liên hệ phổ biến và sự phát triển
Mọi sự vật, hiện tượng trong thế giới đều tồn tại trong mối liên hệ ràng buộc, quy định và chuyển hóa lẫn nhau. Sự phát triển là quá trình vận động theo khuynh hướng đi lên từ thấp đến cao, từ đơn giản đến phức tạp.
- Nguyên tắc toàn diện: Xem xét sự vật ở nhiều mặt, nhiều mối liên hệ, tránh phiến diện siêu hình.
- Nguyên tắc phát triển: Đặt sự vật trong trạng thái vận động, dự báo xu hướng tương lai, tránh bảo thủ trì trệ.
- Nguyên tắc lịch sử - cụ thể: Gắn nhận thức với điều kiện không gian, thời gian cụ thể.

## 2. Quy luật Lượng - Chất
Mọi sự vật đều là sự thống nhất giữa mặt chất (tính quy định khách quan vốn có) và mặt lượng (quy mô, trình độ, tốc độ).
- Sự thay đổi về lượng tích lũy đến điểm nút sẽ dẫn đến bước nhảy làm thay đổi căn bản về chất.
- Ý nghĩa: Trong học tập và công việc phải kiên trì tích lũy về lượng, tránh tư tưởng nôn nóng (tả khuynh) hoặc bảo thủ chần chừ không dám thực hiện bước nhảy (hữu khuynh).

## 3. Quy luật Mâu thuẫn và Quy luật Phủ định của phủ định
Quy luật thống nhất và đấu tranh của các mặt đối lập chỉ ra nguồn gốc, động lực bên trong của sự phát triển. Quy luật phủ định của phủ định chỉ ra khuynh hướng phát triển theo đường xoáy ốc: cái mới ra đời kế thừa yếu tố tích cực của cái cũ trên cơ sở cao hơn.

# Chương 3: Lý luận nhận thức và Thực tiễn

## 1. Vai trò của thực tiễn đối với nhận thức
Thực tiễn là toàn bộ hoạt động vật chất có mục đích, mang tính lịch sử - xã hội của con người nhằm cải biến tự nhiên và xã hội (gồm 3 hình thức: sản xuất vật chất, chính trị - xã hội, thực nghiệm khoa học).
- Thực tiễn là cơ sở, động lực, mục đích của nhận thức và là tiêu chuẩn duy nhất để kiểm tra chân lý.

## 2. Con đường biện chứng của quá trình nhận thức
Nhận thức đi từ trực quan sinh động (nhận thức cảm tính: cảm giác, tri giác, biểu tượng) đến tư duy trừu tượng (nhận thức lý tính: khái niệm, phán đoán, suy lý), và từ tư duy trừu tượng quay trở về thực tiễn để kiểm nghiệm.`,
  },
  {
    id: 'sample-mang-may-tinh',
    subjectName: 'Mạng máy tính cơ bản',
    shortTag: 'CNTT • 3 tín chỉ',
    description: 'Mô hình OSI & TCP/IP, giao thức HTTP/DNS, tầng giao vận TCP vs UDP, địa chỉ IP và định tuyến.',
    color: 'from-sky-600 to-cyan-600',
    rawMarkdown: `# Bài 1: Tổng quan Mạng máy tính và Mô hình phân tầng

## 1. Kiến trúc mạng và chuyển mạch gói
Mạng máy tính là tập hợp các thiết bị đầu cuối (end systems) kết nối qua các liên kết truyền thông và bộ chuyển mạch gói (router, switch).
- Chuyển mạch gói (Packet Switching) chia dữ liệu thành các gói nhỏ, dùng cơ chế lưu và chuyển tiếp (store-and-forward), tận dụng băng thông tốt hơn chuyển mạch kênh (Circuit Switching).
- Bốn loại độ trễ chính trong mạng: trễ xử lý (processing), trễ hàng đợi (queuing), trễ truyền (transmission = L/R), và trễ lan truyền (propagation = d/s).

## 2. Mô hình OSI 7 tầng và TCP/IP 5 tầng
Mô hình OSI gồm 7 tầng: Physical, Data Link, Network, Transport, Session, Presentation, Application. Mô hình TCP/IP thực tế gồm 5 tầng: Application, Transport, Network, Link, Physical.
- Quá trình đóng gói (Encapsulation): Application tạo Message → Transport thêm header thành Segment → Network thành Datagram/Packet → Link thành Frame → Physical truyền bit.

# Bài 2: Tầng Ứng dụng (Application Layer) — HTTP và DNS

## 1. Giao thức HTTP (HyperText Transfer Protocol)
HTTP hoạt động theo mô hình Client-Server trên nền TCP (cổng 80 cho HTTP, 443 cho HTTPS).
- HTTP là giao thức phi trạng thái (stateless); để duy trì phiên người dùng cần dùng Cookie, Session hoặc Token.
- HTTP Non-persistent mở một kết nối TCP riêng cho từng đối tượng; HTTP Persistent (HTTP/1.1+) tái sử dụng kết nối TCP giúp giảm độ trễ RTT.
- Các phương thức phổ biến: GET, POST, PUT, DELETE; mã trạng thái: 200 OK, 301 Moved, 400 Bad Request, 404 Not Found, 500 Internal Server Error.

## 2. Hệ thống phân giải tên miền DNS
DNS (Domain Name System) là cơ sở dữ liệu phân tán phân giải tên miền (như hust.edu.vn) sang địa chỉ IP, chạy chủ yếu trên UDP cổng 53.
- Cấu trúc phân cấp: Root DNS Server → Top-Level Domain (TLD) Server → Authoritative DNS Server, kết hợp Local DNS Resolver có cơ chế bộ nhớ đệm (caching) với TTL.
- Các bản ghi DNS chính: A (IPv4), AAAA (IPv6), NS (Name Server), CNAME (bí danh), MX (Mail Server).

# Bài 3: Tầng Giao vận (Transport Layer) — TCP và UDP

## 1. So sánh UDP và TCP
UDP (User Datagram Protocol) là giao thức không kết nối (connectionless), header nhẹ chỉ 8 byte, không đảm bảo độ tin cậy nhưng độ trễ thấp — phù hợp cho DNS, VoIP, video streaming, game online.
- TCP (Transmission Control Protocol) hướng kết nối, truyền dữ liệu tin cậy (reliable data transfer), có kiểm soát luồng (flow control) và kiểm soát tắc nghẽn (congestion control).

## 2. Bắt tay 3 bước (3-Way Handshake) và Kiểm soát tắc nghẽn TCP
Thiết lập kết nối TCP gồm 3 bước: Client gửi SYN → Server phản hồi SYN-ACK → Client gửi ACK. Đóng kết nối dùng 4 bước FIN/ACK.
- Kiểm soát tắc nghẽn TCP (AIMD): Slow Start (tăng cwnd theo hàm mũ đến ssthresh), Congestion Avoidance (tăng tuyến tính +1 MSS mỗi RTT), và Fast Recovery khi nhận 3 Duplicate ACK.

# Bài 4: Tầng Mạng (Network Layer) — Địa chỉ IP và Định tuyến

## 1. Địa chỉ IPv4, Subnetting và CIDR
Địa chỉ IPv4 dài 32 bit chia làm 4 octet. Kỹ thuật CIDR (Classless Inter-Domain Routing) viết dưới dạng a.b.c.d/x, trong đó x là số bit phần mạng (subnet mask).
- DHCP tự động cấp phát địa chỉ IP động cho thiết bị theo quy trình 4 bước DORA (Discover, Offer, Request, Acknowledge).
- NAT (Network Address Translation) ánh xạ nhiều địa chỉ IP nội bộ (private IP) sang một hoặc ít địa chỉ IP công cộng (public IP) để tiết kiệm không gian IPv4.

## 2. Thuật toán định tuyến
Định tuyến tìm đường đi tối ưu qua các router dựa trên 2 nhóm thuật toán chính:
- Link-State (thuật toán Dijkstra, giao thức OSPF): Mỗi router nắm toàn bộ đồ thị mạng và tự tính đường đi ngắn nhất.
- Distance-Vector (thuật toán Bellman-Ford, giao thức RIP): Router chỉ trao đổi bảng khoảng cách với láng giềng trực tiếp.`,
  },
  {
    id: 'sample-lich-su-dang',
    subjectName: 'Lịch sử Đảng Cộng sản Việt Nam',
    shortTag: 'Lý luận chính trị • 2 tín chỉ',
    description: 'Sự ra đời của Đảng năm 1930, Cách mạng Tháng Tám 1945, kháng chiến chống Pháp/Mỹ và công cuộc Đổi mới 1986.',
    color: 'from-amber-600 to-orange-600',
    rawMarkdown: `# Chương 1: Đảng Cộng sản Việt Nam ra đời (1930) và Cương lĩnh đầu tiên

## 1. Bối cảnh lịch sử và vai trò của Nguyễn Ái Quốc
Cuối thế kỷ XIX - đầu thế kỷ XX, thực dân Pháp xâm lược và áp đặt chính sách khai thác thuộc địa, làm xã hội Việt Nam phân hóa sâu sắc với hai mâu thuẫn cơ bản: mâu thuẫn dân tộc (chủ yếu, gay gắt nhất) và mâu thuẫn giai cấp.
- Các phong trào yêu nước theo khuynh hướng phong kiến (Cần Vương) và dân chủ tư sản (Phan Bội Châu, Phan Châu Trinh) đều thất bại do khủng hoảng về đường lối cứu nước.
- Năm 1920, Nguyễn Ái Quốc đọc Luận cương của Lênin, tìm ra con đường cứu nước theo cách mạng vô sản, chuẩn bị về tư tưởng, chính trị và tổ chức (thành lập Hội Việt Nam Cách mạng Thanh niên năm 1925).

## 2. Hội nghị thành lập Đảng và Cương lĩnh chính trị đầu tiên (2/1930)
Từ ngày 6/1 đến 7/2/1930 tại Hương Cảng (Trung Quốc), Nguyễn Ái Quốc chủ trì Hội nghị hợp nhất 3 tổ chức cộng sản thành Đảng Cộng sản Việt Nam.
- Cương lĩnh chính trị đầu tiên xác định mục tiêu chiến lược: làm tư sản dân quyền cách mạng và thổ địa cách mạng để đi tới xã hội cộng sản.
- Đặt nhiệm vụ giải phóng dân tộc lên hàng đầu; lực lượng cách mạng là toàn dân tộc với nòng cốt là liên minh công - nông.

# Chương 2: Đấu tranh giành chính quyền và Cách mạng Tháng Tám 1945

## 1. Chuyển hướng chỉ đạo chiến lược (1939 – 1941)
Khi Chiến tranh thế giới thứ hai bùng nổ, đặc biệt tại Hội nghị Trung ương 8 (5/1941) do Nguyễn Ái Quốc chủ trì tại Pác Bó (Cao Bằng), Đảng khẳng định giải phóng dân tộc là nhiệm vụ bức thiết hàng đầu, tạm gác khẩu hiệu cách mạng ruộng đất.
- Thành lập Mặt trận Việt Minh (19/5/1941) để đoàn kết mọi tầng lớp nhân dân yêu nước, xúc tiến chuẩn bị khởi nghĩa vũ trang.

## 2. Cao trào kháng Nhật và Tổng khởi nghĩa Tháng Tám 1945
Ngày 9/3/1945, Nhật đảo chính Pháp; Ban Thường vụ Trung ương Đảng ra Chỉ thị "Nhật - Pháp bắn nhau và hành động của chúng ta" (12/3/1945), phát động cao trào kháng Nhật cứu nước.
- Tháng 8/1945, Nhật đầu hàng Đồng minh, thời cơ ngàn năm có một xuất hiện. Đảng kịp thời phát động Tổng khởi nghĩa giành chính quyền trên cả nước trong vòng 15 ngày.
- Ngày 2/9/1945, Chủ tịch Hồ Chí Minh đọc Tuyên ngôn Độc lập, khai sinh nước Việt Nam Dân chủ Cộng hòa.

# Chương 3: Công cuộc Đổi mới từ Đại hội VI (1986) đến nay

## 1. Bối cảnh và nội dung đột phá của Đại hội VI (12/1986)
Trước khủng hoảng kinh tế - xã hội nghiêm trọng do cơ chế tập trung quan liêu bao cấp kéo dài và lạm phát phi mã, Đại hội VI (12/1986) đã nhìn thẳng vào sự thật, khởi xướng đường lối Đổi mới toàn diện.
- Đổi mới tư duy, trọng tâm là đổi mới kinh tế: xóa bỏ cơ chế bao cấp, phát triển nền kinh tế hàng hóa nhiều thành phần vận hành theo cơ chế thị trường có sự quản lý của Nhà nước.
- Thực hiện 3 chương trình kinh tế lớn: Lương thực - thực phẩm, Hàng tiêu dùng và Hàng xuất khẩu.

## 2. Thành tựu và bài học kinh nghiệm của thời kỳ Đổi mới
Việt Nam thoát khỏi khủng hoảng kinh tế - xã hội, giữ vững ổn định chính trị, hội nhập quốc tế sâu rộng (gia nhập ASEAN 1995, WTO 2007).
- Bài học cốt lõi: Kiên định mục tiêu độc lập dân tộc gắn liền với chủ nghĩa xã hội; đổi mới phải vì lợi ích của nhân dân; kết hợp sức mạnh dân tộc với sức mạnh thời đại.`,
  },
];
