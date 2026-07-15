# @tommyfgj/plugin-data-source-readonly-mysql

NocoBase 只读外部 SQL 数据源插件，支持 **MySQL** 与 **Doris（MySQL 协议）** 两种入口，复用同一套服务端逻辑。

## 功能

- 注册两种数据源类型：`readonly-mysql`、`readonly-doris`
- 连接外部数据库后，手动选择要加载的表（不会自动同步全部表）
- 只读访问：禁止 create / update / destroy 等写操作
- 支持「从数据库加载表」与「同步字段变更」
- 支持从 NocoBase 中卸载已加载的表（不删除物理表和数据）

## 安装

在 NocoBase 项目根目录执行：

```bash
yarn pm add @tommyfgj/plugin-data-source-readonly-mysql --registry https://github.com/tommyfgj/plugin-data-source-readonly-mysql.git
# 或手动 clone 到 packages/plugins/@tommyfgj/plugin-data-source-readonly-mysql 后：
yarn install
yarn build @tommyfgj/plugin-data-source-readonly-mysql
yarn pm enable @tommyfgj/plugin-data-source-readonly-mysql
```

> 若使用源码安装，请将插件目录放到 `packages/plugins/@tommyfgj/plugin-data-source-readonly-mysql`。

## 依赖补丁

当前版本的「从数据库加载表 / 同步字段 / 刷新状态 / 删除表」等功能，需要对 `@nocobase/plugin-data-source-manager` 做少量适配。

补丁文件位于插件目录 `patches/plugin-data-source-manager.patch`。在 NocoBase **源码根目录**（含 `packages/` 的 `src/` 目录）执行：

```bash
git apply packages/plugins/@tommyfgj/plugin-data-source-readonly-mysql/patches/plugin-data-source-manager.patch
yarn build @nocobase/plugin-data-source-manager
```

若插件是单独 clone 的，请将补丁路径替换为实际位置。

## 使用

1. 进入 **设置 → 数据源管理 → 添加数据源**
2. 选择 **只读 MySQL** 或 **只读 Doris**
3. 填写连接信息并保存
4. 进入该数据源的 **数据表** 页面，使用 **从数据库同步 → 从数据库加载表** 选择要导入的表
5. 字段结构变化时，可使用 **同步字段变更**
6. 不需要的表可通过 **删除** 从 NocoBase 中卸载

## Doris 说明

Doris 通过 MySQL 协议连接，但元数据与部分类型（如 `LARGEINT`、`DATETIMEV2`、`ARRAY`）与标准 MySQL 不同。插件内置 `DorisIntrospector` 处理这些差异；建议使用 **只读 Doris** 入口而非 **只读 MySQL**。

## 依赖兼容性说明

插件管理器中的「依赖兼容性检查」会比较：

- **插件的版本**：构建时写入 `dist/externalVersion.js` 的精确依赖版本
- **版本范围**：当前 NocoBase 运行环境要求的范围（如 `2.0.x`）

若你在 **NocoBase 2.1.x 源码** 中构建插件，但部署到 **Docker 2.0.x 镜像**，会出现 `@nocobase/*` 显示 `No` 的警告。这通常**不影响插件运行**，只是版本号记录不一致。

**建议**：

1. 在与运行环境相同版本的 NocoBase 中构建插件
2. 或使用 `./manage.sh build-plugin`，脚本会自动将 `externalVersion` 对齐到 Docker 镜像版本

```bash
./manage.sh build-plugin
./manage.sh restart
```

```bash
yarn build @tommyfgj/plugin-data-source-readonly-mysql
yarn test packages/plugins/@tommyfgj/plugin-data-source-readonly-mysql/src/server/__tests__
```

## License

AGPL-3.0
