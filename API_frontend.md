 前端 API 调用说明

## 学生姓名查询接口

### 接口信息

- **接口地址**: `GET /api/student/{student_id}/name`
- **部署地址**: `https://jcososnvyogo.sealosbja.site`
- **完整URL**: `https://jcososnvyogo.sealosbja.site/api/student/{student_id}/name`
- **请求方法**: `GET`
- **Content-Type**: `application/json`
- **认证**: ❌ **不需要认证**，可直接调用
- **说明**: 根据学生ID查询对应的学生姓名，用于前端展示时将ID转换为姓名

### ⚠️ 重要提示

1. **路径格式**: 使用 `/api/student/{id}/name`，**不要**使用 `/nodejs/api/...`
2. **不需要认证**: 该接口是公开接口，不需要token或任何认证信息
3. **服务类型**: 这是 FastAPI 服务的接口，不是 Node.js 服务的接口

### 🔴 当前接口状态

**最后测试时间**: 2025-11-24

**测试结果**:
- ✅ **接口路由已正确部署**（接口已在 OpenAPI 文档中注册）
- ✅ 服务健康检查正常 (`/api/health` 返回正常)
- ✅ **数据库连接正常** (`/api/test-database` 返回成功)
- ⚠️ **接口当前返回 500 Internal Server Error**
- ⚠️ 错误信息: "数据库SDK未安装。注意：如果系统能上传数据，SDK应该是已安装的，请检查部署环境配置"

**当前状态**:
- 接口路由 `/api/student/{student_id}/name` 已正确注册
- 接口可以正常访问（不再是 404）
- 数据库SDK已安装且连接正常（`/api/test-database` 测试通过）
- **问题分析**: 学生姓名查询接口的代码逻辑可能有问题，或使用了不同的数据库连接方式

**排查发现**:
1. ✅ `/api/test-database` 接口返回成功，说明数据库SDK已安装
2. ✅ `/api/health` 接口正常，说明服务运行正常
3. ❌ `/api/student/{student_id}/name` 接口返回 500，但错误信息提示"如果系统能上传数据，SDK应该是已安装的"
4. **结论**: 问题可能是接口代码逻辑问题，而非SDK未安装

**建议**:
- 前端代码应妥善处理 500 错误
- 建议使用降级方案（如显示学生ID或"未知学生"）
- 需要后端检查学生姓名查询接口的代码实现，可能是初始化或连接方式的问题

### 请求参数

| 参数名 | 类型 | 位置 | 必填 | 说明 |
|--------|------|------|------|------|
| student_id | string | 路径参数 | 是 | 学生ID |

### 请求示例

#### JavaScript (Fetch API)

```javascript
/**
 * 根据学生ID查询学生姓名
 * @param {string} studentId - 学生ID
 * @returns {Promise<string|null>} 学生姓名，查询失败返回null
 */
async function getStudentName(studentId) {
    try {
        // 使用完整的部署地址，或根据环境变量配置
        const baseUrl = 'https://jcososnvyogo.sealosbja.site'; // 或从环境变量读取
        const encodedId = encodeURIComponent(studentId);
        const response = await fetch(`${baseUrl}/api/student/${encodedId}/name`);
        
        // 处理错误状态码
        if (response.status === 404) {
            console.warn('学生姓名查询接口未找到 (404)，接口可能尚未部署');
            return null;
        }
        
        if (response.status === 500) {
            console.warn('学生姓名查询接口服务器错误 (500)，可能是数据库配置问题');
            return null;
        }
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success && data.name) {
            return data.name;
        }
        
        // 未找到或name为空
        console.warn(`未找到学生姓名: ${data.message}`);
        return null;
        
    } catch (error) {
        console.error('查询学生姓名失败:', error);
        return null;
    }
}

// 使用示例
const studentName = await getStudentName('12345');
console.log('学生姓名:', studentName);
```

#### TypeScript

```typescript
interface StudentNameResponse {
    success: boolean;
    student_id: string;
    name: string | null;
    message: string;
    timestamp: string;
}

/**
 * 根据学生ID查询学生姓名
 */
async function getStudentName(studentId: string): Promise<string | null> {
    try {
        const baseUrl = 'https://jcososnvyogo.sealosbja.site';
        const encodedId = encodeURIComponent(studentId);
        const response = await fetch(`${baseUrl}/api/student/${encodedId}/name`);
        
        // 处理错误状态码
        if (response.status === 404) {
            console.warn('学生姓名查询接口未找到 (404)，接口可能尚未部署');
            return null;
        }
        
        if (response.status === 500) {
            console.warn('学生姓名查询接口服务器错误 (500)，可能是数据库配置问题');
            return null;
        }
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data: StudentNameResponse = await response.json();
        
        if (data.success && data.name) {
            return data.name;
        }
        
        console.warn(`未找到学生姓名: ${data.message}`);
        return null;
        
    } catch (error) {
        console.error('查询学生姓名失败:', error);
        return null;
    }
}
```

#### Axios

```javascript
import axios from 'axios';

/**
 * 根据学生ID查询学生姓名
 */
async function getStudentName(studentId) {
    try {
        const baseUrl = 'https://jcososnvyogo.sealosbja.site';
        const encodedId = encodeURIComponent(studentId);
        const response = await axios.get(`${baseUrl}/api/student/${encodedId}/name`);
        const data = response.data;
        
        if (data.success && data.name) {
            return data.name;
        }
        
        console.warn(`未找到学生姓名: ${data.message}`);
        return null;
        
    } catch (error) {
        if (error.response) {
            // 处理错误状态码
            if (error.response.status === 404) {
                console.warn('学生姓名查询接口未找到 (404)，接口可能尚未部署');
            } else if (error.response.status === 500) {
                console.warn('学生姓名查询接口服务器错误 (500)，可能是数据库配置问题');
            } else {
                console.error('查询失败:', error.response.data);
            }
        } else {
            // 请求失败
            console.error('请求失败:', error.message);
        }
        return null;
    }
}
```

### 响应格式

#### 成功响应 (200)

```json
{
    "success": true,
    "student_id": "12345",
    "name": "张三",
    "message": "查询成功",
    "timestamp": "2024-01-01T12:00:00.000000"
}
```

#### 未找到记录 (200)

```json
{
    "success": false,
    "student_id": "12345",
    "name": null,
    "message": "未找到ID为 12345 的学生记录",
    "timestamp": "2024-01-01T12:00:00.000000"
}
```

#### 404 错误响应（接口未部署）

```json
{
    "detail": "Not Found"
}
```

#### 500 错误响应（数据库配置问题）

```json
{
    "detail": "数据库SDK未安装。注意：如果系统能上传数据，SDK应该是已安装的，请检查部署环境配置"
}
```

**注意**: 虽然错误信息提示"SDK未安装"，但 `/api/test-database` 接口测试成功，说明SDK已安装。问题可能是接口代码逻辑或初始化方式的问题。

#### 其他错误响应 (500)

```json
{
    "detail": "数据库连接失败: ..."
}
```

### 响应字段说明

| 字段名 | 类型 | 说明 |
|--------|------|------|
| success | boolean | 查询是否成功 |
| student_id | string | 查询的学生ID |
| name | string \| null | 学生姓名，未找到时为null |
| message | string | 查询结果消息 |
| timestamp | string | 响应时间戳（ISO格式） |

### 错误处理

#### HTTP 状态码

- `200`: 请求成功（无论是否找到记录）
- `404`: 接口未找到（接口可能尚未部署或路由未注册）
- `500`: 服务器内部错误（数据库连接失败、配置错误等）

#### 常见错误场景

1. **接口未部署 (404)** - ⚠️ 已解决
   ```json
   {
       "detail": "Not Found"
   }
   ```
   - **原因**: 接口路由可能尚未正确部署到生产环境
   - **处理**: 前端应妥善处理此错误，使用降级方案（显示学生ID或"未知学生"）
   - **状态**: ✅ 接口已正确部署（2025-11-24）

2. **数据库SDK未安装 (500)** - ⚠️ 当前问题
   ```json
   {
       "detail": "数据库SDK未安装。注意：如果系统能上传数据，SDK应该是已安装的，请检查部署环境配置"
   }
   ```
   - **原因**: 虽然 `/api/test-database` 测试成功，但学生姓名查询接口仍返回此错误
   - **分析**: 可能是接口代码逻辑问题，或使用了不同的数据库连接/初始化方式
   - **处理**: 前端应妥善处理此错误，使用降级方案（显示学生ID或"未知学生"）
   - **解决**: 联系后端工程师检查学生姓名查询接口的代码实现

3. **其他数据库配置问题 (500)**
   ```json
   {
       "detail": "数据库SDK未安装，请联系管理员"
   }
   ```

4. **环境变量配置缺失 (500)**
   ```json
   {
       "detail": "数据库配置不完整，请联系管理员"
   }
   ```

5. **数据库连接失败 (500)**
   ```json
   {
       "detail": "数据库连接失败: ..."
   }
   ```

### 使用场景示例

#### 场景1: 在表格中显示学生姓名

```javascript
// 假设有一个学生ID列表
const studentIds = ['12345', '67890', '11111'];

// 批量查询并显示
async function displayStudentNames(studentIds) {
    const nameMap = {};
    
    // 并发查询所有学生姓名
    const promises = studentIds.map(async (id) => {
        const name = await getStudentName(id);
        nameMap[id] = name || '未知';
    });
    
    await Promise.all(promises);
    
    // 使用nameMap渲染表格
    return nameMap;
}
```

#### 场景2: 在详情页显示学生姓名

```javascript
// React组件示例
function StudentDetail({ studentId }) {
    const [studentName, setStudentName] = useState('');
    const [loading, setLoading] = useState(true);
    
    useEffect(() => {
        async function fetchName() {
            setLoading(true);
            const name = await getStudentName(studentId);
            setStudentName(name || '未知学生');
            setLoading(false);
        }
        fetchName();
    }, [studentId]);
    
    if (loading) return <div>加载中...</div>;
    
    return <div>学生姓名: {studentName}</div>;
}
```

#### 场景3: 带缓存的查询

```javascript
// 简单的内存缓存
const nameCache = new Map();

async function getStudentNameWithCache(studentId) {
    // 先检查缓存
    if (nameCache.has(studentId)) {
        return nameCache.get(studentId);
    }
    
    // 查询并缓存
    const name = await getStudentName(studentId);
    if (name) {
        nameCache.set(studentId, name);
    }
    
    return name;
}
```

### 注意事项

1. **路径参数编码**: 如果student_id包含特殊字符，请确保正确编码
   ```javascript
   const encodedId = encodeURIComponent(studentId);
   const response = await fetch(`/api/student/${encodedId}/name`);
   ```

2. **错误处理**: 建议始终处理错误情况，避免因网络或服务器问题导致页面崩溃

3. **性能优化**: 如果需要批量查询多个学生姓名，可以考虑：
   - 使用并发请求（Promise.all）
   - 实现本地缓存机制
   - 在服务端实现批量查询接口（如需要）

4. **默认值**: 当查询失败或未找到记录时，建议显示友好的默认值（如"未知学生"）而不是显示null或空字符串

### 测试接口

可以使用以下方式测试接口：

#### 使用 curl

```bash
# 生产环境
curl -X GET "https://jcososnvyogo.sealosbja.site/api/student/12345/name"

# 本地开发环境（如果运行在本地）
curl -X GET "https://jcososnvyogo.sealosbja.site/api/student/12345/name"
```

#### 使用浏览器

直接在浏览器地址栏访问：
```
https://jcososnvyogo.sealosbja.site/api/student/12345/name
```

#### 使用 Postman

1. 方法: `GET`
2. URL: `https://jcososnvyogo.sealosbja.site/api/student/{student_id}/name`
3. 将 `{student_id}` 替换为实际的学生ID
4. **不需要**添加任何认证头

### API 文档

更多API接口文档和在线测试，请访问：
- **生产环境**:
  - Swagger UI: `https://jcososnvyogo.sealosbja.site/docs`
  - ReDoc: `https://jcososnvyogo.sealosbja.site/redoc`
- **本地开发环境**（如果运行在本地）:
  - Swagger UI: `https://jcososnvyogo.sealosbja.site/docs`
  - ReDoc: `https://jcososnvyogo.sealosbja.site/redoc`

### 故障排查

#### 如果遇到 **404 Not Found** 错误：

**当前状态** (2025-11-24): ✅ 接口已正确部署，不再返回 404

1. **检查服务是否正常运行**:
   ```bash
   curl https://jcososnvyogo.sealosbja.site/api/health
   ```
   应该返回 `{"status": "healthy", "service": "nebula-api", ...}`

2. **检查接口是否在 OpenAPI 文档中注册**:
   ```bash
   curl -s "https://jcososnvyogo.sealosbja.site/openapi.json" | python3 -c "import sys, json; data = json.load(sys.stdin); paths = list(data.get('paths', {}).keys()); print('已注册的API路径:'); [print(f'  - {p}') for p in sorted(paths)]"
   ```
   - ✅ 当前状态 (2025-11-24): `/api/student/{student_id}/name` 已在 OpenAPI 文档中注册
   - 如果接口不在列表中，需要联系后端工程师确认接口部署状态

3. **确认路径格式**:
   - ✅ 正确: `/api/student/{id}/name`
   - ❌ 错误: `/nodejs/api/student/{id}/name`

4. **检查学生ID编码**:
   确保使用 `encodeURIComponent(studentId)` 对ID进行编码

5. **前端降级处理**:
   - 当接口返回 404 时，前端应显示学生ID或"未知学生"
   - 避免因接口未部署导致页面功能异常

6. **如果服务已修复但仍返回404**:
   - 可能是服务未重启，请等待服务重启后重试
   - 检查浏览器缓存，尝试强制刷新（Ctrl+F5 或 Cmd+Shift+R）

#### 如果遇到 **500 Internal Server Error**:

**当前状态** (2025-11-24): ⚠️ 接口返回 500，错误信息为"数据库SDK未安装。注意：如果系统能上传数据，SDK应该是已安装的，请检查部署环境配置"

1. **检查错误详情**:
   ```bash
   curl -s "https://jcososnvyogo.sealosbja.site/api/student/12345/name" | python3 -m json.tool
   ```
   当前返回: `{"detail": "数据库SDK未安装。注意：如果系统能上传数据，SDK应该是已安装的，请检查部署环境配置"}`

2. **排查结果**:
   - ✅ `/api/test-database` 接口测试成功，说明数据库SDK已安装且连接正常
   - ✅ `/api/health` 接口正常，说明服务运行正常
   - ❌ `/api/student/{student_id}/name` 接口返回 500 错误
   - **结论**: 问题可能是接口代码逻辑问题，而非SDK未安装

3. **可能原因**:
   - 接口代码中检查SDK的方式有问题
   - 接口使用了不同的数据库连接/初始化方式
   - 环境变量或配置问题，导致接口无法正确初始化数据库连接

4. **处理建议**:
   - 前端应妥善处理 500 错误，使用降级方案（显示学生ID或"未知学生"）
   - 联系后端开发人员检查学生姓名查询接口的代码实现
   - 接口路由已正确注册，500错误是代码逻辑问题，不影响接口路由可用性

#### 测试命令

```bash
# 测试健康检查
curl https://jcososnvyogo.sealosbja.site/api/health

# 测试数据库连接（✅ 成功）
curl https://jcososnvyogo.sealosbja.site/api/test-database

# 测试学生接口（⚠️ 返回 500，但数据库连接正常）
curl https://jcososnvyogo.sealosbja.site/api/student/12345/name

# 检查 OpenAPI 文档
curl -s "https://jcososnvyogo.sealosbja.site/openapi.json" | python3 -m json.tool
```

