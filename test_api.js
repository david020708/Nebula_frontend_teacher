#!/usr/bin/env node

/**
 * API测试脚本 - 测试学生姓名查询接口
 * 使用方法: node test_api.js [student_id]
 */

const axios = require('axios');

// API配置
const BASE_URL = 'https://jsbgwdooqbgq.sealosbja.site';
// 尝试两个可能的路径
const API_ENDPOINTS = [
    '/api/student',           // 标准路径
    '/nodejs/api/student'     // 带前缀的路径（类似登录接口）
];

// 从环境变量或命令行参数获取token
const AUTH_TOKEN = process.env.AUTH_TOKEN || process.argv.find(arg => arg.startsWith('--token='))?.split('=')[1] || null;

// 测试用的学生ID列表（如果命令行没有提供）
const TEST_STUDENT_IDS = [
    '12345',
    '67890',
    'test_student_1',
    'test_student_2'
];

/**
 * 测试单个学生ID的姓名查询
 */
async function testGetStudentName(studentId, endpoint = null) {
    const encodedId = encodeURIComponent(studentId.trim());
    const endpointsToTest = endpoint ? [endpoint] : API_ENDPOINTS;
    
    for (const apiEndpoint of endpointsToTest) {
        const apiUrl = `${BASE_URL}${apiEndpoint}/${encodedId}/name`;
        
        console.log('\n' + '='.repeat(60));
        console.log(`测试学生ID: ${studentId}`);
        console.log(`API URL: ${apiUrl}`);
        console.log('-'.repeat(60));
        
        try {
            const startTime = Date.now();
            const headers = {
                'Content-Type': 'application/json'
            };
            
            // 如果提供了token，添加到请求头
            if (AUTH_TOKEN) {
                headers['Authorization'] = `Bearer ${AUTH_TOKEN}`;
            }
            
            const response = await axios.get(apiUrl, {
                headers: headers,
                timeout: 15000
            });
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            console.log(`✅ 请求成功 (${duration}ms)`);
            console.log(`状态码: ${response.status}`);
            console.log(`响应数据:`, JSON.stringify(response.data, null, 2));
            
            // 验证响应格式
            const data = response.data;
            if (data.success && data.name) {
                console.log(`✅ 找到学生姓名: ${data.name}`);
            } else if (data.success === false) {
                console.log(`⚠️  未找到学生记录: ${data.message || 'Unknown'}`);
            } else {
                console.log(`⚠️  响应格式异常`);
            }
            
            return {
                success: true,
                studentId,
                endpoint: apiEndpoint,
                data: response.data,
                duration
            };
            
        } catch (error) {
            console.log(`❌ 请求失败`);
            
            if (error.response) {
                // 服务器返回了错误状态码
                console.log(`状态码: ${error.response.status}`);
                console.log(`错误信息:`, JSON.stringify(error.response.data, null, 2));
                
                // 如果是404且还有其他路径要测试，继续尝试
                if (error.response.status === 404 && endpointsToTest.length > 1 && endpointsToTest.indexOf(apiEndpoint) < endpointsToTest.length - 1) {
                    console.log(`\n尝试下一个路径...`);
                    continue;
                }
                
                return {
                    success: false,
                    studentId,
                    endpoint: apiEndpoint,
                    error: {
                        status: error.response.status,
                        data: error.response.data
                    }
                };
            } else if (error.request) {
                // 请求已发送但没有收到响应
                console.log(`错误: 无法连接到服务器`);
                console.log(`详情: ${error.message}`);
                return {
                    success: false,
                    studentId,
                    endpoint: apiEndpoint,
                    error: {
                        type: 'network',
                        message: error.message
                    }
                };
            } else {
                // 其他错误
                console.log(`错误: ${error.message}`);
                return {
                    success: false,
                    studentId,
                    endpoint: apiEndpoint,
                    error: {
                        type: 'other',
                        message: error.message
                    }
                };
            }
        }
    }
    
    // 所有路径都失败了
    return {
        success: false,
        studentId,
        error: {
            type: 'all_paths_failed',
            message: '所有API路径都返回错误'
        }
    };
}

/**
 * 批量测试多个学生ID
 */
async function testBatch(studentIds) {
    console.log('\n' + '='.repeat(60));
    console.log('批量测试模式');
    console.log(`测试 ${studentIds.length} 个学生ID`);
    console.log('='.repeat(60));
    
    const results = [];
    
    // 并发测试
    const promises = studentIds.map(studentId => testGetStudentName(studentId));
    const batchResults = await Promise.allSettled(promises);
    
    batchResults.forEach((result, index) => {
        if (result.status === 'fulfilled') {
            results.push(result.value);
        } else {
            results.push({
                success: false,
                studentId: studentIds[index],
                error: {
                    type: 'promise_rejected',
                    message: result.reason?.message || 'Unknown error'
                }
            });
        }
    });
    
    // 统计结果
    const successCount = results.filter(r => r.success).length;
    const failCount = results.length - successCount;
    const avgDuration = results
        .filter(r => r.duration)
        .reduce((sum, r) => sum + r.duration, 0) / successCount || 0;
    
    console.log('\n' + '='.repeat(60));
    console.log('测试结果统计');
    console.log('-'.repeat(60));
    console.log(`总测试数: ${results.length}`);
    console.log(`成功: ${successCount}`);
    console.log(`失败: ${failCount}`);
    if (successCount > 0) {
        console.log(`平均响应时间: ${avgDuration.toFixed(2)}ms`);
    }
    console.log('='.repeat(60));
    
    return results;
}

/**
 * 主函数
 */
async function main() {
    console.log('\n' + '='.repeat(60));
    console.log('学生姓名查询API测试工具');
    console.log('='.repeat(60));
    console.log(`API Base URL: ${BASE_URL}`);
    console.log(`尝试的API路径:`);
    API_ENDPOINTS.forEach(endpoint => {
        console.log(`  - ${endpoint}/<student_id>/name`);
    });
    
    // 从命令行参数获取学生ID（过滤掉token参数）
    const args = process.argv.slice(2).filter(arg => !arg.startsWith('--token='));
    
    if (AUTH_TOKEN) {
        console.log(`使用认证Token: ${AUTH_TOKEN.substring(0, 20)}...`);
    } else {
        console.log('未提供认证Token（如果API需要认证，请使用 --token=YOUR_TOKEN）');
    }
    
    if (args.length > 0) {
        // 测试命令行提供的ID
        const studentIds = args;
        if (studentIds.length === 1) {
            // 单个测试
            await testGetStudentName(studentIds[0]);
        } else {
            // 批量测试
            await testBatch(studentIds);
        }
    } else {
        // 使用默认测试ID
        console.log('\n未提供学生ID，使用默认测试ID列表');
        await testBatch(TEST_STUDENT_IDS);
    }
    
    console.log('\n测试完成！\n');
}

// 运行测试
main().catch(error => {
    console.error('\n❌ 测试脚本执行失败:', error);
    process.exit(1);
});

