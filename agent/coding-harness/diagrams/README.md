# 三张图读懂 Coding Harness Lab

[回项目](../README.md) · [按事件看源码](../src/loop.ts)

## 组件如何配合

```mermaid
flowchart TD
    CLI["CLI"] --> L["Agent Loop"]
    L <--> C["Context Manager"]
    C --> M["Model Provider"]
    M --> L
    L --> T["Tool System"]
    T --> R["Execution Environment"]
    R --> L
    L --> S["Session Manager"]
    S --> DB["SQLite"]
    S --> P["JSON 回放"]
    P --> W["浏览器三视图"]
```

图表示信息走向。主循环负责调用各模块，适配器只看上下文管理器产出的请求，网页从导出的记录读数据。

## 同一轮有四个调用时

```mermaid
sequenceDiagram
    participant L as 主循环
    participant M as 模型适配器
    participant T as 工具与运行时
    participant S as 会话
    L->>M: 带上初测错误
    M-->>L: 四个读文件请求
    L->>L: 整批校验编号和预算
    loop 每次读取
        L->>T: 发送路径和调用编号
        T-->>L: 文件内容
        L->>S: 记录事件
    end
    L->>M: 一组请求和四份对应结果
    M-->>L: 四个修改请求
    L->>T: 核对版本并写入
    alt 文件冲突
        T-->>L: 保留用户改动
        L->>S: 记录失败并停止
    else 修改成功
        T-->>L: 返回修改记录
        L->>M: 反馈修改结果
        M-->>L: 请求复测
        L->>T: 运行固定测试
    end
```

## 一个练习数据库里存放什么

```mermaid
erDiagram
    events {
        INTEGER seq PK
        TEXT body
    }
    checkpoint {
        INTEGER id PK
        TEXT body
    }
    logs {
        INTEGER id PK
        TEXT body
    }
```

[数据库定义](../src/session.ts)采用一份练习一个库。三张表独立编号，没有虚构的外键关系。`events.body` 存事件 JSON，`checkpoint.body` 存一份可继续的状态，`logs.body` 是完整测试输出。需要多用户和多项目时，再按[会话章节](../docs/06-session.md)拆分。
