# Dance Loop 部署指南

## 线上环境

| 版本 | 地址 | 部署方式 |
|------|------|----------|
| 国际版 | https://dance-loop.vercel.app/ | GitHub 推送自动部署 |
| 国内版 | http://42.193.21.215/dance-loop/ | 手动 scp（文件挂载，即时生效） |

---

## 一、日常发布流程（代码改完之后）

### 第 1 步：推送到 GitHub（Vercel 自动部署）

```bash
# 在项目目录下
git add <改动的文件>
git commit -m "描述改了什么"
git push origin main
```

推送后 Vercel 自动构建部署，1-2 分钟后 https://dance-loop.vercel.app/ 生效。

### 第 2 步：同步到国内服务器

```bash
# 在项目目录下执行（本地电脑），scp 完即生效，无需其他操作
scp index.html root@42.193.21.215:/opt/dance-loop/
scp scripts/*.js root@42.193.21.215:/opt/dance-loop/scripts/
```

如果新增了文件（比如新的 JS 模块、图片等），需要单独 scp。例如：

```bash
scp scripts/newModule.js root@42.193.21.215:/opt/dance-loop/scripts/
```

---

## 二、国内服务器架构

### 服务器信息

- IP：42.193.21.215
- 系统：Ubuntu
- 配置：2 核 2G 内存 50G 系统盘
- Docker 容器：`dance-loop`（nginx:alpine）

### 容器配置

容器通过 volume 挂载静态文件，更新文件无需进入容器：

```
/opt/dance-loop (宿主机) → /usr/share/nginx/html/dance-loop (容器内, 只读)
```

### Nginx 配置

```nginx
server {
    listen 80;
    server_name localhost;
    charset utf-8;

    location /dance-loop/ {
        alias /usr/share/nginx/html/dance-loop/;
        index index.html;
        try_files $uri $uri/ /dance-loop/index.html;
    }

    location = / {
        return 301 /dance-loop/;
    }
}
```

- `http://42.193.21.215/dance-loop/` → 访问 dance-loop
- `http://42.193.21.215/` → 自动跳转到 `/dance-loop/`

---

## 三、首次部署回顾（已完成，仅供参考）

### Vercel 侧

1. `gh auth login` 登录 GitHub CLI
2. `git init` → 提交代码 → `gh repo create dance-loop --public --source=. --push`
3. Vercel 控制台 → Add New Project → Import `dance-loop` 仓库 → Deploy

### 国内服务器侧

1. 停掉并删除旧容器（原 ruoyi 全套）：

```bash
docker stop ruoyi-frontend ruoyi-backend ruoyi-mysql ruoyi-redis
docker rm ruoyi-frontend ruoyi-backend ruoyi-mysql ruoyi-redis
```

2. 服务器创建目录并上传文件：

```bash
mkdir -p /opt/dance-loop/scripts
```

```bash
# 本地电脑执行
scp index.html root@42.193.21.215:/opt/dance-loop/
scp scripts/*.js root@42.193.21.215:/opt/dance-loop/scripts/
```

3. 启动 dance-loop 容器（挂载静态文件目录）：

```bash
docker run -d --name dance-loop --restart always -p 80:80 -v /opt/dance-loop:/usr/share/nginx/html/dance-loop:ro nginx:alpine
```

4. 写入 Nginx 配置：

```bash
docker exec dance-loop sh -c "echo 'server { listen 80; server_name localhost; charset utf-8; location /dance-loop/ { alias /usr/share/nginx/html/dance-loop/; index index.html; try_files \$uri \$uri/ /dance-loop/index.html; } location = / { return 301 /dance-loop/; } }' > /etc/nginx/conf.d/default.conf"
docker exec dance-loop nginx -s reload
```

---

## 四、容器恢复（如果容器被误删）

由于 Nginx 配置在容器内部，容器删除后需要重新配置：

```bash
# 1. 重新启动容器
docker run -d --name dance-loop --restart always -p 80:80 -v /opt/dance-loop:/usr/share/nginx/html/dance-loop:ro nginx:alpine

# 2. 重新写入 Nginx 配置
docker exec dance-loop sh -c "echo 'server { listen 80; server_name localhost; charset utf-8; location /dance-loop/ { alias /usr/share/nginx/html/dance-loop/; index index.html; try_files \$uri \$uri/ /dance-loop/index.html; } location = / { return 301 /dance-loop/; } }' > /etc/nginx/conf.d/default.conf"
docker exec dance-loop nginx -s reload
```

静态文件在宿主机 `/opt/dance-loop/` 中，不会丢失。

---

## 五、注意事项

- **Vercel 端**：推送 main 分支即自动部署，无需手动操作
- **国内端**：scp 上传到 `/opt/dance-loop/` 即生效（volume 挂载），无需 docker cp
- **防火墙**：服务器 80 端口已在腾讯云轻量服务器防火墙中放行
- **GitHub 仓库**：https://github.com/chouxiaobai/dance-loop
- **后续扩展**：如需绑定域名，需先完成 ICP 备案
