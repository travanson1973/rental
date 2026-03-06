# 🏘️ Rental - Quản Lý Nhà Cho Thuê

Stack: React + Node.js + SQLite | Chạy trên Oracle Linux

---

## 🚀 Chạy lần đầu (Development)

### 1. Cài backend
```bash
cd backend
npm install
npm run dev
# Backend chạy tại http://localhost:3001
```

### 2. Cài frontend (terminal mới)
```bash
cd frontend
npm install
npm run dev
# Frontend chạy tại http://localhost:5173
```

Mở trình duyệt: **http://localhost:5173**

---

## 🌐 Deploy Production (Oracle Linux)

### Build frontend
```bash
cd frontend
npm run build
```

### Chạy backend với PM2
```bash
cd backend
pm2 start src/app.js --name rental-backend
pm2 save && pm2 startup
```

### Cấu hình Nginx (/etc/nginx/conf.d/rental.conf)
```nginx
server {
    listen 80;
    server_name YOUR_SERVER_IP;

    root /var/www/rental/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
    }

    location /uploads/ {
        alias /var/www/rental/backend/uploads/;
    }
}
```

```bash
sudo nginx -t && sudo systemctl reload nginx
```

---

## 📁 Cấu trúc
```
rental/
├── backend/
│   ├── src/
│   │   ├── app.js              # Entry point
│   │   ├── database/
│   │   │   ├── db.js           # Kết nối SQLite
│   │   │   └── schema.sql      # Tạo bảng tự động
│   │   ├── routes/             # API endpoints
│   │   └── middleware/
│   │       └── upload.js       # Upload file
│   └── uploads/                # File đính kèm
└── frontend/
    └── src/
        ├── pages/              # Dashboard, Properties, Rooms, Tenants, Contracts, Bills, Settings
        ├── components/         # Layout (sidebar)
        └── api/axios.js        # Gọi API
```

## 🔧 API Endpoints
| Method | URL | Chức năng |
|--------|-----|-----------|
| GET/POST | /api/properties | Danh sách / thêm BĐS |
| GET/POST | /api/rooms | Danh sách / thêm phòng |
| GET/POST | /api/tenants | Người thuê |
| GET/POST | /api/contracts | Hợp đồng |
| GET/POST | /api/bills | Hóa đơn tháng |
| PUT | /api/bills/:id/pay | Đánh dấu đã thu |
| GET | /api/bills/stats/summary | Thống kê dashboard |
| GET/POST | /api/utilities | Cấu hình đơn giá |
# SONTV
# rental
